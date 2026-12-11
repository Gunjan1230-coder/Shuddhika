"""
Shuddhika – Flask backend
=========================
Endpoints
  GET  /api/health    -> which models loaded (and why not, if they failed)
  GET  /api/models    -> details of both models
  POST /api/predict   -> multipart/form-data, field "image" (JPG/JPEG/PNG)

Model 1  (models/Onion_Model_1_Final.keras)
    MobileNetV2 classifier, 4 classes (0 Class_1, 1 Class_2, 2 Extra_Class, 3 Reject).
    The saved model already contains Rescaling(1/127.5, offset=-1), i.e. the MobileNetV2
    [-1, 1] scaling. It therefore receives RAW 0-255 pixels, 224x224 RGB. Scaling again
    here would be a bug (double scaling).

Model 2  (models/saved_onion_model/)
    One-Class SVM anomaly detector trained on 554 BAD-quality onion images only:
      1. mobilenet_feature_extractor.keras -> 1280-d features
         (its (x / 127.5) - 1 scaling is also INSIDE the saved model -> raw 0-255 in)
      2. scaler.pkl        -> StandardScaler
      3. one_class_svm.pkl -> OneClassSVM (RBF, nu=0.05)
    Inlier  = similar to the learned bad-quality patterns.
    Outlier = different from them (NOT proof of good quality).
    It has no class names and no probabilities, so no confidence is reported for it.
"""
import io
import os

import numpy as np
from flask import Flask, jsonify, request
from PIL import Image, UnidentifiedImageError

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODELS_DIR = os.path.join(BASE_DIR, "models")

# ---- configuration (override with environment variables if needed) ----
MODEL1_PATH = os.environ.get("MODEL1_PATH", os.path.join(MODELS_DIR, "Onion_Model_1_Final.keras"))
MODEL2_DIR = os.environ.get("MODEL2_DIR", os.path.join(MODELS_DIR, "saved_onion_model"))
M2_EXTRACTOR = "mobilenet_feature_extractor.keras"
M2_SCALER = "scaler.pkl"
M2_SVM = "one_class_svm.pkl"

IMG_SIZE = (224, 224)
MAX_UPLOAD_MB = 10

MODEL1_CLASSES = ["Class_1", "Class_2", "Extra_Class", "Reject"]  # index order = class_mapping.json
MODEL1_TEST_ACCURACY = 0.7938  # verified test accuracy supplied by the project owner (79.38 %)

# WORKING ASSUMPTION used only to say whether the two outputs point the same way.
# Model 2 learned *bad-quality* onions, so Model 1's "Reject" is treated as its bad-quality class.
# This is NOT a grade mapping. Change this set if the team decides otherwise.
MODEL1_BAD_QUALITY_CLASSES = {"Reject"}

M2_SIMILAR = "Similar to learned bad-quality onion patterns"
M2_DIFFERENT = "Different from learned bad-quality onion patterns"

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = MAX_UPLOAD_MB * 1024 * 1024

# Allow the React dev server (different port) to call this API.
try:
    from flask_cors import CORS

    CORS(app)
except ImportError:  # minimal fallback so the API still works without flask-cors installed
    @app.after_request
    def _cors(resp):
        resp.headers["Access-Control-Allow-Origin"] = "*"
        resp.headers["Access-Control-Allow-Headers"] = "Content-Type"
        return resp

# ---------------------------------------------------------------------------
# Model loading – each model loads independently and records WHY it failed
# ---------------------------------------------------------------------------
STATE = {
    "tf": None,
    "model1": None, "model1_error": None,
    "extractor": None, "scaler": None, "svm": None, "model2_error": None,
}


def _missing(path):
    return None if os.path.isfile(path) else f"File not found: {path}"


def load_models():
    # --- TensorFlow (needed by both .keras files) ---
    tf_error = None
    try:
        import tensorflow as tf

        STATE["tf"] = tf
    except Exception as e:  # noqa: BLE001
        tf_error = f"TensorFlow could not be imported: {e}"

    # --- Model 1 ---
    err = _missing(MODEL1_PATH) or tf_error
    if err is None:
        try:
            STATE["model1"] = STATE["tf"].keras.models.load_model(MODEL1_PATH, compile=False)
            out = STATE["model1"].output_shape
            if out[-1] != len(MODEL1_CLASSES):
                STATE["model1"] = None
                err = f"Model 1 has {out[-1]} outputs, expected {len(MODEL1_CLASSES)}."
        except Exception as e:  # noqa: BLE001
            err = f"Could not load Model 1: {e}"
    STATE["model1_error"] = err

    # --- Model 2 (three files; all must load) ---
    paths = [os.path.join(MODEL2_DIR, n) for n in (M2_EXTRACTOR, M2_SCALER, M2_SVM)]
    err = next((m for m in map(_missing, paths) if m), None) or tf_error
    if err is None:
        try:
            import joblib

            extractor = STATE["tf"].keras.models.load_model(paths[0], compile=False)
            scaler = joblib.load(paths[1])
            svm = joblib.load(paths[2])
            n_feat = extractor.output_shape[-1]
            if not (scaler.n_features_in_ == svm.n_features_in_ == n_feat):
                raise ValueError(
                    f"Feature size mismatch: extractor={n_feat}, scaler={scaler.n_features_in_}, svm={svm.n_features_in_}"
                )
            STATE["extractor"], STATE["scaler"], STATE["svm"] = extractor, scaler, svm
        except Exception as e:  # noqa: BLE001
            err = f"Could not load Model 2: {e}"
    STATE["model2_error"] = err

    for n, key in (("Model 1", "model1_error"), ("Model 2", "model2_error")):
        print(f"[shuddhika] {n}: {'LOADED' if STATE[key] is None else 'FAILED - ' + STATE[key]}")


load_models()

# ---------------------------------------------------------------------------
# Image validation + separate preprocessing for each model
# ---------------------------------------------------------------------------
def read_image(file_storage):
    """Validate the upload and return an RGB PIL image."""
    try:
        data = file_storage.read()
        Image.open(io.BytesIO(data)).verify()  # detects corrupt / non-image files
        img = Image.open(io.BytesIO(data))
        if img.format not in ("JPEG", "PNG"):
            raise ValueError("Only JPG, JPEG and PNG images are supported.")
        return img.convert("RGB")
    except ValueError:
        raise
    except (UnidentifiedImageError, OSError, SyntaxError):
        raise ValueError("The uploaded file is not a valid image.")


def preprocess_model1(img):
    """
    Model 1 was trained with tf.keras.utils.image_dataset_from_directory(image_size=(224,224)),
    which resizes with tf.image.resize (bilinear). We do the same so inference matches training.
    Pixel scaling to [-1, 1] happens INSIDE the model (Rescaling layer) -> keep 0-255 here.
    """
    arr = np.asarray(img, dtype="float32")[None, ...]
    if STATE["tf"] is not None:
        return STATE["tf"].image.resize(arr, IMG_SIZE).numpy()  # bilinear by default
    return np.asarray(img.resize(IMG_SIZE, Image.BILINEAR), dtype="float32")[None, ...]


def preprocess_model2(img):
    """
    Model 2's feature extractor also contains its own (x/127.5)-1 scaling -> keep 0-255 here.
    The teammate's training notebook was not provided, so the resize method (bilinear) is an
    assumption; confirm it matches how the 554 training images were loaded.
    """
    return np.asarray(img.resize(IMG_SIZE, Image.BILINEAR), dtype="float32")[None, ...]


# ---------------------------------------------------------------------------
# Predictions
# ---------------------------------------------------------------------------
def predict_model1(img):
    if STATE["model1"] is None:
        return {"name": "MobileNetV2", "status": "unavailable", "error": STATE["model1_error"] or "Model 1 not loaded."}
    probs = STATE["model1"].predict(preprocess_model1(img), verbose=0)[0]
    idx = int(np.argmax(probs))
    return {
        "name": "MobileNetV2",
        "status": "ready",
        "predicted_class": MODEL1_CLASSES[idx],
        "confidence": float(probs[idx]),                 # 0-1
        "confidence_percent": round(float(probs[idx]) * 100, 2),
        "probabilities": {c: float(p) for c, p in zip(MODEL1_CLASSES, probs)},
    }


def predict_model2(img):
    name = "One-Class SVM Anomaly Detector"
    if STATE["svm"] is None:
        return {"name": name, "status": "unavailable", "error": STATE["model2_error"] or "Model 2 not loaded."}
    features = STATE["extractor"].predict(preprocess_model2(img), verbose=0)   # (1, 1280)
    scaled = STATE["scaler"].transform(features)
    is_inlier = int(STATE["svm"].predict(scaled)[0]) == 1                      # +1 inlier / -1 outlier
    score = float(STATE["svm"].decision_function(scaled)[0])                   # >0 inlier, <0 outlier
    return {
        "name": name,
        "status": "ready",
        "output_type": "one_class",
        "predicted_class": M2_SIMILAR if is_inlier else M2_DIFFERENT,
        "is_inlier": is_inlier,
        "decision_score": score,
        "confidence": None,  # a One-Class SVM score is not a probability
        "note": (
            "This model only detects similarity to its bad-quality training images. "
            "It does not independently determine the final onion grade."
        ),
    }


def combine_results(m1, m2):
    """
    >>> ALL COMBINATION LOGIC LIVES HERE (never in React). <<<
    No formula, no grade. We only describe, in words, whether the two outputs point the same way,
    using MODEL1_BAD_QUALITY_CLASSES as the working assumption (see top of file).
    """
    PENDING = "Final grade pending verified grading criteria"
    points = []
    ok1, ok2 = m1.get("status") == "ready", m2.get("status") == "ready"

    if ok1:
        points.append(f"Model 1 predicted {m1['predicted_class'].replace('_', ' ')} ({m1['confidence_percent']:.1f}% confidence).")
    else:
        points.append("Model 1 is unavailable, so there is no class prediction.")
    if ok2:
        points.append(f"Model 2 judged the onion: {m2['predicted_class'].lower()}.")
    else:
        points.append("Model 2 is unavailable, so there is no similarity result.")

    if not (ok1 and ok2):
        return {
            "prediction": PENDING,
            "explanation": "Only one model produced a result, so the two outputs cannot be compared. "
                           "The final official grade is pending verified grading criteria.",
            "summary_points": points,
            "models_agree": None,
            "verified": False,
        }

    m1_bad = m1["predicted_class"] in MODEL1_BAD_QUALITY_CLASSES
    m2_bad = bool(m2["is_inlier"])
    consistent = m1_bad == m2_bad

    if m1_bad and m2_bad:
        why = "Both outputs point towards poor quality."
    elif not m1_bad and not m2_bad:
        why = "Neither output points towards poor quality (this does not prove good quality)."
    elif m1_bad:
        why = "Model 1 indicates poor quality, but Model 2 found the onion different from its bad-quality patterns."
    else:
        why = "Model 1 does not indicate poor quality, but Model 2 found the onion similar to bad-quality patterns."

    points.append(f"Indications are {'consistent' if consistent else 'conflicting'}: {why}")
    points.append(
        "Working assumption: only Model 1's “Reject” class is treated as a bad-quality indication. "
        "This is not an official grading rule."
    )
    return {
        "prediction": PENDING,
        "explanation": f"{why} The two models perform different tasks, and the final official grade "
                       "is pending verified grading criteria.",
        "summary_points": points,
        "models_agree": consistent,
        "verified": False,
    }


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------
@app.get("/api/health")
def health():
    ok1, ok2 = STATE["model1"] is not None, STATE["svm"] is not None
    status = "healthy" if (ok1 and ok2) else "degraded" if (ok1 or ok2) else "unavailable"
    body = {
        "status": status,
        "model_1": "loaded" if ok1 else "failed",
        "model_2": "loaded" if ok2 else "failed",
    }
    if not ok1:
        body["model_1_error"] = STATE["model1_error"]
    if not ok2:
        body["model_2_error"] = STATE["model2_error"]
    return jsonify(body), (200 if status != "unavailable" else 503)


@app.get("/api/models")
def models_info():
    return jsonify({"models": [
        {
            "id": "model_1", "name": "MobileNetV2", "architecture": "MobileNetV2 classifier (transfer learning)",
            "framework": "TensorFlow / Keras", "file": os.path.basename(MODEL1_PATH),
            "dataset": "Roboflow onion classification dataset", "input_size": "224 × 224",
            "classes": MODEL1_CLASSES, "accuracy": MODEL1_TEST_ACCURACY,
            "status": "ready" if STATE["model1"] is not None else "unavailable",
        },
        {
            "id": "model_2", "name": "One-Class SVM Anomaly Detector",
            "architecture": "MobileNetV2 feature extractor (1280-d) → StandardScaler → One-Class SVM (RBF, nu=0.05)",
            "framework": "TensorFlow / Keras + scikit-learn",
            "file": "saved_onion_model/ (feature extractor + scaler + SVM)",
            "dataset": "554 bad-quality onion images only",
            "input_size": "224 × 224", "output_type": "one_class",
            "output": "Similar / different to learned bad-quality patterns, with a decision score (no class labels, no probability)",
            "status": "ready" if STATE["svm"] is not None else "unavailable",
        },
    ]})


@app.post("/api/predict")
def predict():
    file = request.files.get("image")
    if file is None or file.filename == "":
        return jsonify({"success": False, "error": "No image was uploaded (expected field 'image')."}), 400
    try:
        img = read_image(file)
    except ValueError as e:
        return jsonify({"success": False, "error": str(e)}), 400

    if STATE["model1"] is None and STATE["svm"] is None:
        return jsonify({"success": False, "error": "No model is loaded on the server. Check /api/health for details."}), 503

    try:
        m1, m2 = predict_model1(img), predict_model2(img)
    except Exception as e:  # noqa: BLE001
        app.logger.exception("Prediction failed")
        return jsonify({"success": False, "error": f"Prediction failed: {e}"}), 500

    return jsonify({
        "success": True,
        "image": file.filename,
        "model_1": m1,
        "model_2": m2,
        "combined_result": combine_results(m1, m2),
    })


@app.errorhandler(413)
def too_large(_):
    return jsonify({"success": False, "error": f"Image is too large (max {MAX_UPLOAD_MB} MB)."}), 413


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 5000)), debug=False)

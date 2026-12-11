# Shuddhika – Flask backend

## Run

```bash
cd shuddhika-backend
python -m venv venv && source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt                      # Python 3.10–3.12 recommended for TensorFlow
python smoke_test.py path/to/an_onion.jpg            # loads BOTH real models and prints real predictions
python app.py                                        # http://localhost:5000
```

On start-up the console prints `Model 1: LOADED/FAILED …` and `Model 2: LOADED/FAILED …`.

## API
| Endpoint | Notes |
|---|---|
| `GET /api/health` | `{"status":"healthy\|degraded\|unavailable","model_1":"loaded\|failed","model_2":"loaded\|failed"}` plus `model_N_error` when failed (HTTP 503 only if no model loaded) |
| `GET /api/models` | model details used by the Models page |
| `POST /api/predict` | multipart field `image` (JPG/JPEG/PNG, ≤ 10 MB) |

## How the models are used
- **Model 1** – 224×224 RGB, raw 0–255 pixels. The `x/127.5 − 1` MobileNetV2 scaling is *inside* the saved model, so it is not repeated. Resized with `tf.image.resize` (bilinear), as in training. Returns class, probabilities and top confidence.
- **Model 2** – feature extractor → scaler → One-Class SVM, trained on 554 **bad-quality** onions only. Returns inlier/outlier wording and the decision score; no class labels, no confidence.
- **Combined result** – `combine_results()` in `app.py`. It describes whether the two outputs are consistent or conflicting and states that the final grade is pending verified criteria. No formula, no Grade A/B/URS.
  - Working assumption (editable: `MODEL1_BAD_QUALITY_CLASSES`): Model 1's `Reject` = bad-quality indication.

/**
 * ============================================================
 *  Shuddhika – API layer (all communication with Flask lives here)
 * ============================================================
 *  The React app NEVER runs model inference. It only:
 *    1. sends the image to Flask  -> POST /api/predict
 *    2. (optional) asks Flask for model info -> GET /api/models
 *    3. (optional) pings Flask   -> GET /api/health
 *
 *  The backend URL comes from the VITE_API_URL environment variable
 *  (see .env.example). Defaults to http://localhost:5000.
 *
 *  The response shape below is the *illustrative* one from the project
 *  brief. When the real contract is finalised, only `normalizePrediction`
 *  (bottom of this file) needs to change.
 */

export const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/+$/, "");

const REQUEST_TIMEOUT_MS = 90_000; // model inference can be slow on first call

/** Error type carrying a `kind` so the UI can show the right message. */
export class ApiError extends Error {
  /** @param {"network"|"timeout"|"server"|"invalid"|"response"} kind */
  constructor(kind, message) {
    super(message);
    this.name = "ApiError";
    this.kind = kind;
  }
}

async function request(path, options = {}, timeoutMs = REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(`${API_BASE}${path}`, { ...options, signal: controller.signal });
  } catch (err) {
    if (err.name === "AbortError") {
      throw new ApiError("timeout", "The server took too long to respond. Please try again.");
    }
    throw new ApiError(
      "network",
      `Cannot reach the Shuddhika server at ${API_BASE}. Check that the Flask backend is running and that CORS is enabled.`
    );
  } finally {
    clearTimeout(timer);
  }
}

async function readJson(res) {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

/**
 * POST /api/predict  (multipart/form-data, field name: "image")
 * ---------------------------------------------------------------
 * INTEGRATION POINT: if your Flask route expects a different field name
 * (e.g. "file"), change the string in `form.append` below.
 */
export async function predictOnion(file) {
  const form = new FormData();
  form.append("image", file);

  const res = await request("/api/predict", { method: "POST", body: form });
  const data = await readJson(res);

  if (!res.ok) {
    const msg = data?.error || data?.message || `Server returned an error (HTTP ${res.status}).`;
    throw new ApiError(res.status === 400 || res.status === 415 || res.status === 422 ? "invalid" : "server", msg);
  }
  if (!data || data.success === false) {
    throw new ApiError("server", data?.error || data?.message || "The server could not analyse this image.");
  }
  return normalizePrediction(data);
}

/**
 * GET /api/models  (OPTIONAL)
 * ---------------------------------------------------------------
 * Suggested response, so the "Models" page can show real details of Model 2
 * once the backend reads them from your teammate's files:
 * {
 *   "models": [
 *     { "id": "model_1", "name": "MobileNetV2", "architecture": "MobileNetV2",
 *       "file": "Onion_Model_1_Final.keras", "input_size": "224x224",
 *       "classes": ["Class_1","Class_2","Extra_Class","Reject"],
 *       "accuracy": 0.7939, "status": "ready" },
 *     { "id": "model_2", ... }
 *   ]
 * }
 * Returns null when the endpoint doesn't exist yet.
 */
export async function fetchModelInfo() {
  try {
    const res = await request("/api/models", {}, 8000);
    if (!res.ok) return null;
    const data = await readJson(res);
    const list = Array.isArray(data) ? data : data?.models;
    return Array.isArray(list) ? list : null;
  } catch {
    return null;
  }
}

/**
 * GET /api/health
 * Backend replies: { status: "healthy"|"degraded"|"unavailable",
 *                    model_1: "loaded"|"failed", model_2: "loaded"|"failed",
 *                    model_1_error?, model_2_error? }
 * (HTTP 503 is used when no model is loaded, but the JSON body is still read.)
 * Returns { reachable, status, model1, model2, model1Error, model2Error }.
 */
export async function checkHealth() {
  const down = { reachable: false, status: "unreachable", model1: false, model2: false };
  try {
    const res = await request("/api/health", {}, 5000);
    const data = await readJson(res);
    if (!data || typeof data !== "object") return { ...down, reachable: res.ok, status: res.ok ? "unknown" : "unreachable" };
    return {
      reachable: true,
      status: data.status || "unknown",
      model1: data.model_1 === "loaded",
      model2: data.model_2 === "loaded",
      model1Error: data.model_1_error || null,
      model2Error: data.model_2_error || null,
    };
  } catch {
    return down;
  }
}

/* ------------------------------------------------------------------ */
/*  Response normalisation                                             */
/* ------------------------------------------------------------------ */

/** Accepts 0–1 or 0–100 and returns a 0–100 number (or null). */
export function toPercent(value) {
  const n = typeof value === "string" ? parseFloat(value) : value;
  if (typeof n !== "number" || Number.isNaN(n)) return null;
  const pct = n <= 1 ? n * 100 : n;
  return Math.max(0, Math.min(100, pct));
}

function normalizeModel(raw, fallbackName) {
  if (!raw || typeof raw !== "object") {
    return { available: false, name: fallbackName, status: "missing", error: "No prediction was returned for this model." };
  }
  const hasClass = typeof raw.predicted_class === "string" && raw.predicted_class.trim() !== "";
  if (raw.error || !hasClass) {
    return {
      available: false,
      name: raw.name || fallbackName,
      status: "error",
      error: raw.error || "This model did not return a predicted class.",
    };
  }
  return {
    available: true,
    name: raw.name || fallbackName,
    predictedClass: raw.predicted_class,
    confidence: toPercent(raw.confidence), // may be null if backend didn't send it
    status: raw.status || "ready",
    // One-class / anomaly models (e.g. Model 2) give a signed score instead of a probability
    outputType: raw.output_type || null,
    isInlier: typeof raw.is_inlier === "boolean" ? raw.is_inlier : null,
    decisionScore: typeof raw.decision_score === "number" ? raw.decision_score : null,
    note: typeof raw.note === "string" ? raw.note : null,
    // Optional extras if the backend provides them (e.g. all class probabilities)
    probabilities: raw.probabilities && typeof raw.probabilities === "object" ? raw.probabilities : null,
  };
}

/**
 * Turn the backend JSON into the structure the UI uses.
 * Nothing is invented here: missing fields stay missing.
 */
export function normalizePrediction(data) {
  const c = data.combined_result;
  const combined =
    c && typeof c === "object"
      ? {
          prediction: c.prediction ?? null,
          explanation: c.explanation ?? null,
          points: Array.isArray(c.summary_points) ? c.summary_points.filter((p) => typeof p === "string") : [],
          // true = indications consistent, false = conflicting, null = not determined
          modelsAgree: typeof c.models_agree === "boolean" ? c.models_agree : null,
          // Optional: let backend flag results whose grading mapping is not verified yet
          verified: typeof c.verified === "boolean" ? c.verified : null,
        }
      : null;

  return {
    imageRef: data.image ?? null,
    model1: normalizeModel(data.model_1, "Model 1 – MobileNetV2"),
    model2: normalizeModel(data.model_2, "Model 2"),
    combined,
    analysedAt: new Date().toISOString(),
  };
}

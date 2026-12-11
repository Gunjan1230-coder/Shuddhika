# Shuddhika – Frontend

React (Vite) frontend for **Shuddhika – Purity in Every Grade**, the AI-powered onion quality inspection and grading system.
The browser never runs a model: it uploads the image to the Flask backend and displays whatever the backend returns.

## Quick start

Requires Node.js 18+.

```bash
cd shuddhika-frontend
npm install
cp .env.example .env      # set VITE_API_URL to your Flask server
npm run dev               # http://localhost:5173
```

Production build: `npm run build` (output in `dist/`).

## Folder structure

```
public/logo.png            Shuddhika logo
src/
  services/api.js          ALL Flask communication + response normalisation
  hooks/useAnalysis.js     upload -> analyse -> result flow, history
  components/              Layout, UploadZone, ModelCard, CombinedResult, ResultsView, LoadingPanel, Alert
  pages/                   Dashboard, Analyse, Models, History
  utils/helpers.js         validation, formatting, localStorage history
  index.css                design system (green + plum palette from the logo)
```

## Backend contract (to be finalised)

| Endpoint | Purpose | Required? |
|---|---|---|
| `POST /api/predict` | multipart/form-data, field **`image`** | yes |
| `GET /api/models` | model details for the Models page | optional |
| `GET /api/health` | drives the "Backend online" pill | optional |

`/api/predict` response (illustrative – only `src/services/api.js → normalizePrediction` must change if the real one differs):

```json
{
  "success": true,
  "model_1": { "name": "MobileNetV2", "predicted_class": "...", "confidence": 0.91 },
  "model_2": { "name": "...",         "predicted_class": "...", "confidence": 0.87 },
  "combined_result": { "prediction": "...", "explanation": "...", "models_agree": true }
}
```

Optional extras the UI will use if present: `probabilities` (object of class → score) per model, `status`, `error` per model, and `combined_result.verified` (`false` shows an "unverified rules" note).
Confidence may be `0–1` or `0–100`.

### Flask requirements
- Enable CORS (`pip install flask-cors`; `CORS(app)`).
- Return JSON errors as `{ "success": false, "error": "message" }` with an appropriate HTTP status.

## What is (and isn't) shown
- No predictions, grades or statistics are hardcoded.
- Model 1's file name, classes and 79.39% test accuracy come from your brief (Models page). Model 2 shows "awaiting details" until the backend supplies them.
- The combined result and the Grade A / B / URS mapping are **only displayed**, never computed, in React.
- History is stored in the browser's localStorage (real analyses only).

## Next step
Share the Model 2 ZIP; its architecture, input size, preprocessing and classes will be inspected before wiring the Flask side.

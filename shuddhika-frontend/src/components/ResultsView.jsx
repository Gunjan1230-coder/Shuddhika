import { RefreshCw, Printer, Download, CheckCircle2, Clock } from "lucide-react";
import ModelCard from "./ModelCard";
import CombinedResult from "./CombinedResult";
import Alert from "./Alert";
import { downloadJson, formatDateTime } from "../utils/helpers";

/** Full results dashboard shown after a successful /api/predict call. */
export default function ResultsView({ result, previewUrl, fileName, onReset }) {
  const { model1, model2, combined } = result;
  const bothDown = !model1.available && !model2.available;
  const oneDown = !bothDown && (!model1.available || !model2.available);

  const exportJson = () =>
    downloadJson(`shuddhika-report-${Date.now()}.json`, {
      app: "Shuddhika",
      image_file: fileName,
      analysed_at: result.analysedAt,
      model_1: model1,
      model_2: model2,
      combined_result: combined,
    });

  return (
    <div className="results" id="print-area">
      <div className="results-head">
        <div>
          <h1>Analysis Report</h1>
          <p className="muted">
            <Clock size={14} /> {formatDateTime(result.analysedAt)}
          </p>
        </div>
        <div className="btn-row no-print">
          <button className="btn btn-ghost" onClick={exportJson}>
            <Download size={17} /> JSON
          </button>
          <button className="btn btn-ghost" onClick={() => window.print()}>
            <Printer size={17} /> Print report
          </button>
          <button className="btn btn-primary" onClick={onReset}>
            <RefreshCw size={17} /> Analyse another
          </button>
        </div>
      </div>

      {bothDown ? (
        <Alert type="error" title="No model returned a prediction">
          The backend responded, but neither model produced a usable result. Check the Flask logs.
        </Alert>
      ) : oneDown ? (
        <Alert type="warning" title="Only one model returned a prediction">
          Results are shown for the available model. The combined result may be incomplete.
        </Alert>
      ) : (
        <Alert type="success" title="Analysis complete">
          Both models returned a prediction for this image.
        </Alert>
      )}

      <div className="results-grid">
        <div className="card image-card">
          <span className="eyebrow">Uploaded image</span>
          <div className="result-img">
            <img src={previewUrl} alt="Analysed onion" />
          </div>
          <div className="file-meta small">
            <CheckCircle2 size={16} />
            <strong title={fileName}>{fileName}</strong>
          </div>
        </div>

        <div className="results-models">
          <ModelCard index={1} model={model1} subtitle="Roboflow onion dataset" />
          <ModelCard index={2} model={model2} subtitle="Anomaly detector · bad-quality onions only" />
        </div>
      </div>

      <CombinedResult combined={combined} />
    </div>
  );
}

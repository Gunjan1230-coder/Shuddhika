import { Cpu, CheckCircle2, AlertTriangle, CircleSlash } from "lucide-react";
import { prettyLabel } from "../utils/helpers";

/** Colour band for the confidence bar (purely visual, not a grade). */
function band(pct) {
  if (pct == null) return "none";
  if (pct >= 80) return "high";
  if (pct >= 55) return "mid";
  return "low";
}

function StatusBadge({ model }) {
  if (model.available)
    return (
      <span className="badge badge-ok">
        <CheckCircle2 size={13} /> {model.status === "ready" ? "Prediction ready" : model.status}
      </span>
    );
  if (model.status === "missing")
    return (
      <span className="badge badge-muted">
        <CircleSlash size={13} /> No data
      </span>
    );
  return (
    <span className="badge badge-bad">
      <AlertTriangle size={13} /> Unavailable
    </span>
  );
}

/**
 * One card per model. Everything shown comes from the backend response.
 * `model` is the normalised object from services/api.js.
 */
export default function ModelCard({ index, model, subtitle }) {
  const pct = model.available ? model.confidence : null;
  const probs = model.available && model.probabilities ? Object.entries(model.probabilities) : [];

  return (
    <div className={`card model-card ${model.available ? "" : "model-card-off"}`}>
      <div className="model-head">
        <div className="model-icon">
          <Cpu size={20} />
        </div>
        <div>
          <span className="eyebrow">Model {index}</span>
          <h3>{model.name}</h3>
          {subtitle && <span className="muted small">{subtitle}</span>}
        </div>
        <StatusBadge model={model} />
      </div>

      {model.available ? (
        <>
          <div className="predicted">
            <span className="muted small">Predicted class</span>
            <div className="predicted-class">{prettyLabel(model.predictedClass)}</div>
          </div>

          {model.outputType === "one_class" ? (
            /* One-Class SVM: no probability exists, so we show the signed decision score honestly. */
            <div className="conf">
              <div className="conf-row">
                <span className="muted small">Decision score</span>
                <strong>{model.decisionScore == null ? "Not provided" : model.decisionScore.toFixed(3)}</strong>
              </div>
              <p className="small muted">
                {model.isInlier
                  ? "Positive score: the image falls within the learned bad-quality onion profile."
                  : "Negative score: the image falls outside the learned bad-quality onion profile."}{" "}
                This is a score, not a probability or confidence percentage.
              </p>
              <div className="model-note">
                {model.note ||
                  "This model only detects similarity to its bad-quality training images. It does not independently determine the final onion grade."}
              </div>
            </div>
          ) : (
            <div className="conf">
              <div className="conf-row">
                <span className="muted small">Confidence</span>
                <strong>{pct == null ? "Not provided" : `${pct.toFixed(1)}%`}</strong>
              </div>
              <div className="bar">
                <div className={`bar-fill bar-${band(pct)}`} style={{ width: `${pct ?? 0}%` }} />
              </div>
            </div>
          )}

          {probs.length > 0 && (
            <div className="probs">
              <span className="muted small">All class scores</span>
              {probs.map(([label, value]) => {
                const p = Math.min(100, Math.max(0, value <= 1 ? value * 100 : value));
                return (
                  <div className="prob-row" key={label}>
                    <span>{prettyLabel(label)}</span>
                    <div className="bar bar-thin">
                      <div className="bar-fill bar-neutral" style={{ width: `${p}%` }} />
                    </div>
                    <em>{p.toFixed(1)}%</em>
                  </div>
                );
              })}
            </div>
          )}
        </>
      ) : (
        <div className="model-error">
          <AlertTriangle size={18} />
          <p>{model.error}</p>
        </div>
      )}
    </div>
  );
}

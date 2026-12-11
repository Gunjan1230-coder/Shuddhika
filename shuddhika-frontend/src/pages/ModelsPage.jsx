import { Cpu, FileCode2, Target, Layers, Ruler, Hourglass } from "lucide-react";
import { toPercent } from "../services/api";
import { prettyLabel } from "../utils/helpers";
import Alert from "../components/Alert";

/**
 * Model 1 details come from the project brief (supplied by you).
 * Model 2 details are NOT assumed — they appear only once the backend
 * reports them through GET /api/models.
 */
const MODEL_1_REFERENCE = {
  name: "MobileNetV2",
  file: "Onion_Model_1_Final.keras",
  framework: "TensorFlow / Keras",
  dataset: "Roboflow onion classification dataset",
  classes: ["Class_1", "Class_2", "Extra_Class", "Reject"],
  accuracy: 0.7938, // verified test accuracy (79.38%); the backend's /api/models value overrides this
};

function Row({ icon: Icon, label, children }) {
  return (
    <div className="info-row">
      <Icon size={17} />
      <span className="muted small">{label}</span>
      <div>{children}</div>
    </div>
  );
}

function ModelInfoCard({ index, info, pending }) {
  const acc = info?.accuracy != null ? toPercent(info.accuracy) : null;
  return (
    <div className="card info-card">
      <div className="model-head">
        <div className="model-icon">
          <Cpu size={20} />
        </div>
        <div>
          <span className="eyebrow">Model {index}</span>
          <h3>{info?.name || "Model 2"}</h3>
        </div>
      </div>

      {pending ? (
        <div className="pending-box">
          <Hourglass size={22} />
          <p>
            Details for this model will appear here once they are provided by the backend
            (<code>GET /api/models</code>). Nothing is assumed in the meantime.
          </p>
        </div>
      ) : (
        <>
          {acc != null && (
            <div className="acc">
              <div className="conf-row">
                <span className="muted small">Test accuracy</span>
                <strong>{acc.toFixed(2)}%</strong>
              </div>
              <div className="bar">
                <div className="bar-fill bar-high" style={{ width: `${acc}%` }} />
              </div>
            </div>
          )}
          {(info.architecture || info.framework) && (
            <Row icon={Cpu} label="Architecture">
              {info.architecture || info.framework}
              {info.architecture && info.framework ? ` · ${info.framework}` : ""}
            </Row>
          )}
          {info.file && (
            <Row icon={FileCode2} label="Model file">
              <code>{info.file}</code>
            </Row>
          )}
          {info.dataset && (
            <Row icon={Target} label="Training data">
              {info.dataset}
            </Row>
          )}
          {info.input_size && (
            <Row icon={Ruler} label="Input size">
              {Array.isArray(info.input_size) ? info.input_size.join(" × ") : info.input_size}
            </Row>
          )}
          {Array.isArray(info.classes) && info.classes.length > 0 && (
            <Row icon={Layers} label="Output classes">
              <div className="chips">
                {info.classes.map((c, i) => (
                  <span className="chip" key={`${c}-${i}`}>
                    {i}: {prettyLabel(c)}
                  </span>
                ))}
              </div>
            </Row>
          )}
          {info.output && (
            <Row icon={Target} label="Output">
              {info.output}
            </Row>
          )}
          {info.status && (
            <Row icon={Cpu} label="Status">
              {info.status}
            </Row>
          )}
        </>
      )}
    </div>
  );
}

export default function ModelsPage({ modelInfo, health }) {
  // Merge: backend info (if any) wins over the static reference for Model 1
  const backend1 = modelInfo?.find((m) => /1/.test(String(m.id ?? m.name))) || null;
  const backend2 = modelInfo?.find((m) => /2/.test(String(m.id ?? m.name))) || null;
  const model1 = { ...MODEL_1_REFERENCE, ...(backend1 || {}) };

  return (
    <div>
      <div className="page-head">
        <h1>Model performance</h1>
        <p className="muted">
          Two independent models inspect every image. Their class labels differ, so results are not merged in the
          browser — the combined result is produced by the backend.
        </p>
      </div>
      {health?.reachable && (health.model1Error || health.model2Error) && (
        <Alert type="error" title="A model failed to load on the server">
          {[health.model1Error && `Model 1: ${health.model1Error}`, health.model2Error && `Model 2: ${health.model2Error}`]
            .filter(Boolean)
            .join("  ")}
        </Alert>
      )}
      <div className="models-grid">
        <ModelInfoCard index={1} info={model1} />
        <ModelInfoCard index={2} info={backend2} pending={!backend2} />
      </div>
    </div>
  );
}

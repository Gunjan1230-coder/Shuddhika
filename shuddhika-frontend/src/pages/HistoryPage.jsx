import { Trash2, Inbox } from "lucide-react";
import { formatDateTime, prettyLabel } from "../utils/helpers";

/** History is stored only in this browser (localStorage) — it is real data from your own analyses. */
export default function HistoryPage({ history, onClear, onNavigate }) {
  return (
    <div>
      <div className="page-head page-head-row">
        <div>
          <h1>Prediction history</h1>
          <p className="muted">Saved locally in this browser. It is never sent anywhere.</p>
        </div>
        {history.length > 0 && (
          <button className="btn btn-ghost btn-danger" onClick={onClear}>
            <Trash2 size={17} /> Clear history
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="card empty">
          <Inbox size={42} />
          <h3>No analyses yet</h3>
          <p className="muted">Your completed analyses will appear here.</p>
          <button className="btn btn-primary" onClick={() => onNavigate("analyse")}>
            Analyse an onion
          </button>
        </div>
      ) : (
        <div className="history-list">
          {history.map((h) => (
            <div className="card history-item" key={h.id}>
              {h.thumb ? <img src={h.thumb} alt="" /> : <div className="thumb-ph" />}
              <div className="history-info">
                <strong title={h.fileName}>{h.fileName}</strong>
                <span className="muted small">{formatDateTime(h.at)}</span>
              </div>
              <div className="history-preds">
                <span className="chip">M1: {h.model1 ? prettyLabel(h.model1) : "—"}</span>
                <span className="chip">M2: {h.model2 ? prettyLabel(h.model2) : "—"}</span>
                <span className="chip chip-green">{h.combined || "No combined result"}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

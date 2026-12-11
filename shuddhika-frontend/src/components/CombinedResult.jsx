import { Layers, CheckCircle2, XCircle, HelpCircle, ShieldAlert } from "lucide-react";

/**
 * "Combined Onion Quality Result".
 * The combination logic lives in Flask. This component only DISPLAYS what the
 * backend returns – it never merges classes or probabilities, and never
 * invents a Grade A / B / URS label.
 */
export default function CombinedResult({ combined }) {
  const hasPrediction = combined && combined.prediction;
  const agree = combined?.modelsAgree;
  const unverified = combined?.verified === false;

  return (
    <section className="combined">
      <div className="combined-glow" />
      <div className="combined-head">
        <div className="combined-icon">
          <Layers size={24} />
        </div>
        <div>
          <span className="eyebrow eyebrow-light">Final decision</span>
          <h2>Combined Onion Quality Result</h2>
        </div>
      </div>

      {!combined ? (
        <div className="combined-body">
          <p className="combined-pred muted-light">No combined result was returned by the backend.</p>
        </div>
      ) : (
        <div className="combined-body">
          <div className="combined-main">
            <span className="small label-light">Final combined prediction</span>
            <div className="combined-pred">{hasPrediction ? combined.prediction : "Not provided"}</div>
            {combined.explanation && <p className="combined-exp">{combined.explanation}</p>}
            {combined.points?.length > 0 && (
              <ul className="combined-points">
                {combined.points.map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
            )}
            {unverified && (
              <div className="combined-note">
                <ShieldAlert size={16} /> Grading rules for this result have not been verified yet.
              </div>
            )}
          </div>

          <div className={`agree agree-${agree === true ? "yes" : agree === false ? "no" : "unk"}`}>
            {agree === true && <CheckCircle2 size={28} />}
            {agree === false && <XCircle size={28} />}
            {agree == null && <HelpCircle size={28} />}
            <div>
              <span className="small label-light">Model indications</span>
              <strong>{agree === true ? "Consistent" : agree === false ? "Conflicting" : "Not determined"}</strong>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

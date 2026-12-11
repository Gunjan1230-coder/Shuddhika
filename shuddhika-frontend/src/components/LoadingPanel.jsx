import { useEffect, useState } from "react";

/**
 * Friendly loading panel shown while the backend is processing.
 * The steps are generic progress hints, NOT results — no predictions are faked.
 */
const STEPS = ["Uploading image", "Pre-processing image", "Running both models", "Preparing combined result"];

export default function LoadingPanel() {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 1400);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="card loading-panel" aria-live="polite">
      <div className="onion-loader">
        <div className="ring" />
        <div className="ring ring-2" />
        <img src="/logo.png" alt="" />
      </div>
      <h3>Inspecting your onion…</h3>
      <ul className="steps">
        {STEPS.map((s, i) => (
          <li key={s} className={i < step ? "done" : i === step ? "now" : ""}>
            <span className="dot" /> {s}
          </li>
        ))}
      </ul>
    </div>
  );
}

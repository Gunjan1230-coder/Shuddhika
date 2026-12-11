import { ScanSearch, Cpu, ShieldCheck, Layers, ArrowRight, UploadCloud, Brain, BadgeCheck, History as HistoryIcon } from "lucide-react";

/**
 * Dashboard overview. Only REAL data is shown:
 *  - backend status (from /api/health)
 *  - number of models reported by the backend (from /api/models)
 *  - number of analyses stored in THIS browser's history
 * No made-up accuracy, throughput or grade statistics.
 */
export default function DashboardPage({ onNavigate, health, modelInfo, history }) {
  const loaded = health?.reachable ? [health.model1, health.model2].filter(Boolean).length : 0;
  const stats = [
    {
      icon: ShieldCheck,
      label: "Backend",
      value: health === null ? "Checking…" : health.reachable ? "Online" : "Offline",
      tone: health?.reachable ? "ok" : health ? "warn" : "neutral",
    },
    {
      icon: Cpu,
      label: "Models loaded",
      value: health?.reachable ? `${loaded} of 2` : "—",
      note: health?.reachable ? (loaded < 2 ? "See Models page for details" : null) : "Backend not reachable",
      tone: health?.reachable ? (loaded === 2 ? "ok" : "warn") : "neutral",
    },
    {
      icon: HistoryIcon,
      label: "Analyses on this device",
      value: String(history.length),
      tone: "neutral",
    },
  ];

  const steps = [
    { icon: UploadCloud, title: "Upload", text: "Add a JPG or PNG photo of an onion." },
    { icon: Brain, title: "Two models analyse", text: "Two separately trained deep learning models inspect it." },
    { icon: Layers, title: "Combine", text: "The backend produces the combined quality result." },
    { icon: BadgeCheck, title: "Review", text: "See individual and combined results in one report." },
  ];

  return (
    <div className="dashboard">
      <section className="hero">
        <div className="hero-text">
          <span className="eyebrow eyebrow-light">AI crop inspection</span>
          <h1>Purity in every grade.</h1>
          <p>
            Shuddhika is an AI-powered onion quality inspection and grading system. Upload an image and compare
            predictions from two independent deep-learning models.
          </p>
          <div className="btn-row">
            <button className="btn btn-light btn-lg" onClick={() => onNavigate("analyse")}>
              <ScanSearch size={19} /> Start analysing <ArrowRight size={17} />
            </button>
            <button className="btn btn-outline-light" onClick={() => onNavigate("models")}>
              View models
            </button>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="hero-disc">
            <img src="/logo.png" alt="" />
          </div>
        </div>
      </section>

      <section className="stat-grid">
        {stats.map(({ icon: Icon, label, value, note, tone }) => (
          <div className="card stat" key={label}>
            <div className={`stat-icon tone-${tone}`}>
              <Icon size={22} />
            </div>
            <div>
              <span className="muted small">{label}</span>
              <strong>{value}</strong>
              {note && <em className="small muted">{note}</em>}
            </div>
          </div>
        ))}
      </section>

      <section>
        <h2 className="section-title">How it works</h2>
        <div className="how-grid">
          {steps.map(({ icon: Icon, title, text }, i) => (
            <div className="card how" key={title}>
              <span className="how-num">{i + 1}</span>
              <Icon size={26} />
              <h3>{title}</h3>
              <p className="muted">{text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

import { useState } from "react";
import { LayoutDashboard, ScanSearch, Cpu, History as HistoryIcon, Menu, X, Wifi, WifiOff, Loader2 } from "lucide-react";

const NAV = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "analyse", label: "Analyse Onion", icon: ScanSearch },
  { id: "models", label: "Models", icon: Cpu },
  { id: "history", label: "History", icon: HistoryIcon },
];

/** Shows server + per-model availability, driven by GET /api/health. */
function BackendPill({ health }) {
  if (health === null)
    return (
      <span className="pill pill-neutral">
        <Loader2 size={14} className="spin" /> Checking server…
      </span>
    );
  if (!health.reachable)
    return (
      <span className="pill pill-warn">
        <WifiOff size={14} /> Backend offline
      </span>
    );
  const loaded = [health.model1, health.model2].filter(Boolean).length;
  const tip = [health.model1Error && `Model 1: ${health.model1Error}`, health.model2Error && `Model 2: ${health.model2Error}`]
    .filter(Boolean)
    .join("\n");
  return (
    <span className={`pill ${loaded === 2 ? "pill-ok" : "pill-warn"}`} title={tip || undefined}>
      <Wifi size={14} /> {loaded === 2 ? "Both models ready" : `${loaded} of 2 models ready`}
    </span>
  );
}

export default function Layout({ view, onNavigate, health, children }) {
  const [open, setOpen] = useState(false);

  const go = (id) => {
    onNavigate(id);
    setOpen(false);
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <div className="sidebar-brand">
          <img src="/logo.png" alt="Shuddhika – Purity in every grade" />
        </div>
        <nav className="nav">
          {NAV.map(({ id, label, icon: Icon }) => (
            <button key={id} className={`nav-item ${view === id ? "active" : ""}`} onClick={() => go(id)}>
              <Icon size={19} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-foot">
          <BackendPill health={health} />
          <p>AI-powered onion quality inspection and grading.</p>
        </div>
      </aside>

      {open && <div className="scrim" onClick={() => setOpen(false)} />}

      <div className="main">
        <header className="topbar">
          <button className="icon-btn menu-btn" onClick={() => setOpen((o) => !o)} aria-label="Toggle navigation">
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
          <div className="topbar-title">
            <span className="brand-word">Shuddhika</span>
            <span className="topbar-sub">Intelligent Onion Quality Grading System</span>
          </div>
          <div className="topbar-right">
            <BackendPill health={health} />
          </div>
        </header>
        <main className="content">{children}</main>
        <footer className="footer">Shuddhika · Purity in every grade</footer>
      </div>
    </div>
  );
}

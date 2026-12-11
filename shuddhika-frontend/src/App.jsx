import { useEffect, useState } from "react";
import Layout from "./components/Layout";
import DashboardPage from "./pages/DashboardPage";
import AnalysePage from "./pages/AnalysePage";
import ModelsPage from "./pages/ModelsPage";
import HistoryPage from "./pages/HistoryPage";
import useAnalysis from "./hooks/useAnalysis";
import { checkHealth, fetchModelInfo } from "./services/api";

export default function App() {
  const [view, setView] = useState("dashboard");
  const [health, setHealth] = useState(null); // null = still checking; else result of checkHealth()
  const [modelInfo, setModelInfo] = useState(null);
  const analysis = useAnalysis();

  // INTEGRATION POINT: ping Flask once on load and every 30 s (optional endpoints).
  useEffect(() => {
    let alive = true;
    const ping = async () => {
      const h = await checkHealth();
      if (!alive) return;
      setHealth(h);
      if (h.reachable) {
        const info = await fetchModelInfo();
        if (alive) setModelInfo(info);
      }
    };
    ping();
    const t = setInterval(ping, 30_000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);

  const navigate = (v) => {
    setView(v);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <Layout view={view} onNavigate={navigate} health={health}>
      {view === "dashboard" && (
        <DashboardPage onNavigate={navigate} health={health} modelInfo={modelInfo} history={analysis.history} />
      )}
      {view === "analyse" && <AnalysePage analysis={analysis} />}
      {view === "models" && <ModelsPage modelInfo={modelInfo} health={health} />}
      {view === "history" && <HistoryPage history={analysis.history} onClear={analysis.clearHistory} onNavigate={navigate} />}
    </Layout>
  );
}

import { useState } from "react";

import { Sidebar, type View } from "./components/Sidebar";
import { AnalysesView } from "./views/AnalysesView";
import { DashboardView } from "./views/DashboardView";
import { MapPlotsView } from "./views/MapPlotsView";

export default function App() {
  const [view, setView] = useState<View>("dashboard");
  const [selectedPlotId, setSelectedPlotId] = useState<string | null>(null);
  const [selectedAnalysisId, setSelectedAnalysisId] = useState<string | null>(null);

  /** Toda troca de tela começa do topo: sem isso, quem sai de uma tela rolada chega à outra já rolada. */
  const goTo = (next: View) => {
    setView(next);
    window.scrollTo({ top: 0 });
  };

  const openPlot = (id: string) => {
    setSelectedPlotId(id);
    goTo("map");
  };

  const openAnalysis = (id: string) => {
    setSelectedAnalysisId(id);
    goTo("analyses");
  };

  return (
    <div className="shell">
      <Sidebar view={view} onChange={goTo} />
      <main className="content">
        {view === "dashboard" && <DashboardView onOpenPlot={openPlot} />}
        {view === "map" && <MapPlotsView selectedPlotId={selectedPlotId} onSelectPlot={setSelectedPlotId} onOpenAnalysis={openAnalysis} />}
        {view === "analyses" && <AnalysesView selectedId={selectedAnalysisId} onSelect={setSelectedAnalysisId} />}
      </main>
    </div>
  );
}

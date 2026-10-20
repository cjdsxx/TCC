import { useState } from "react";

import { Sidebar, type View } from "./components/Sidebar";
import { AnalysesView } from "./views/AnalysesView";
import { DashboardView } from "./views/DashboardView";
import { MapPlotsView } from "./views/MapPlotsView";

export default function App() {
  const [view, setView] = useState<View>("dashboard");
  const [selectedPlotId, setSelectedPlotId] = useState<string | null>(null);
  const [selectedAnalysisId, setSelectedAnalysisId] = useState<string | null>(null);

  const openPlot = (id: string) => {
    setSelectedPlotId(id);
    setView("map");
  };

  const openAnalysis = (id: string) => {
    setSelectedAnalysisId(id);
    setView("analyses");
  };

  return (
    <div className="shell">
      <Sidebar view={view} onChange={setView} />
      <main className="content">
        {view === "dashboard" && <DashboardView onOpenPlot={openPlot} />}
        {view === "map" && <MapPlotsView selectedPlotId={selectedPlotId} onSelectPlot={setSelectedPlotId} onOpenAnalysis={openAnalysis} />}
        {view === "analyses" && <AnalysesView selectedId={selectedAnalysisId} onSelect={setSelectedAnalysisId} />}
      </main>
    </div>
  );
}

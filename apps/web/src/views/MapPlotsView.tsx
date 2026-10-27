import { useMemo, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "../api";
import { EmptyState } from "../components/EmptyState";
import { CsvImport } from "../CsvImport";
import { MapView } from "../MapView";
import { pickOverlayAnalysis, toMapOverlay } from "../overlay";
import { PlotChips } from "../PlotChips";
import { PlotPanel } from "../PlotPanel";
import { analysesQuery, insightsQuery, plotsQuery, typesQuery } from "../queries";
import { UploadForm } from "../UploadForm";
import { usePlotStatuses } from "../usePlotStatuses";

interface MapPlotsViewProps {
  readonly selectedPlotId: string | null;
  readonly onSelectPlot: (id: string | null) => void;
  readonly onOpenAnalysis: (id: string) => void;
}

export function MapPlotsView({ selectedPlotId, onSelectPlot, onOpenAnalysis }: MapPlotsViewProps) {
  const queryClient = useQueryClient();
  const [overlayAnalysisId, setOverlayAnalysisId] = useState<string | null>(null);
  const [isOverlayVisible, setIsOverlayVisible] = useState(true);
  const [isImporting, setIsImporting] = useState(false);
  const types = useQuery(typesQuery);
  const plots = useQuery(plotsQuery);
  const analyses = useQuery({ ...analysesQuery(selectedPlotId), enabled: selectedPlotId !== null });
  // A série só muda quando uma análise conclui: a contagem entra na chave e força nova busca
  const doneCount = analyses.data?.filter((a) => a.status === "done").length ?? 0;
  const insights = useQuery({
    ...insightsQuery(selectedPlotId ?? "", doneCount),
    enabled: selectedPlotId !== null,
    placeholderData: keepPreviousData,
    retry: false,
  });

  const invalidate = (key: string) => queryClient.invalidateQueries({ queryKey: [key] });

  const createPlot = useMutation({
    mutationFn: api.createPlot,
    onSuccess: (plot) => {
      onSelectPlot(plot.id);
      void invalidate("plots");
    },
  });

  const analyzePlot = useMutation({
    mutationFn: api.analyzePlot,
    onSuccess: () => void invalidate("analyses"),
  });

  const deletePlot = useMutation({
    mutationFn: api.deletePlot,
    onSuccess: () => {
      onSelectPlot(null);
      void invalidate("plots");
      void invalidate("analyses");
    },
  });

  const saveSettings = useMutation({
    mutationFn: api.updatePlotSettings,
    onSuccess: () => {
      void invalidate("plots");
      void invalidate("insights");
    },
  });

  const upload = useMutation({
    mutationFn: api.createAnalysis,
    onSuccess: (created) => {
      void invalidate("analyses");
      onOpenAnalysis(created.id);
    },
  });

  const plotList = plots.data ?? [];
  const statusById = usePlotStatuses(plotList);
  const selectedPlot = plotList.find((p) => p.id === selectedPlotId) ?? null;
  // Derivado: se o id clicado não pertence ao talhão atual, cai na mais recente concluída
  const overlayAnalysis = pickOverlayAnalysis(analyses.data ?? [], overlayAnalysisId);
  // Identidade estável: o efeito do MapView recria o L.imageOverlay a cada objeto novo
  const overlay = useMemo(() => toMapOverlay(overlayAnalysis), [overlayAnalysis]);

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Mapa e áreas</h1>
          <p>Desenhe ou importe talhões de eucalipto e reservatórios, selecione um e rode a análise pela imagem de satélite.</p>
        </div>
        {!isImporting && (
          <button type="button" className="btn" onClick={() => setIsImporting(true)}>
            Importar áreas (CSV)
          </button>
        )}
      </header>

      {isImporting && <CsvImport onClose={() => setIsImporting(false)} />}

      {createPlot.isError && (
        <p role="alert" className="error">
          Não foi possível salvar a área: {createPlot.error.message}
        </p>
      )}

      <div className="map-layout">
        <div className="map-column">
          <MapView plots={plotList} selectedId={selectedPlotId} onSelect={onSelectPlot} onCreate={createPlot.mutate} isCreating={createPlot.isPending} overlay={isOverlayVisible ? overlay : null} statusById={statusById} />
          <PlotChips plots={plotList} selectedId={selectedPlotId} onToggle={(id) => onSelectPlot(id === selectedPlotId ? null : id)} />
        </div>

        <div className="side-column">
          {selectedPlot ? (
            <PlotPanel
              plot={selectedPlot}
              insights={insights.data}
              insightsError={insights.error}
              analyses={analyses.data ?? []}
              onAnalyze={(type) => analyzePlot.mutate({ plotId: selectedPlot.id, type })}
              analyzeState={{ isPending: analyzePlot.isPending, error: analyzePlot.error }}
              onSaveSettings={(settings) => saveSettings.mutate({ plotId: selectedPlot.id, settings })}
              settingsState={{ isPending: saveSettings.isPending, error: saveSettings.error }}
              overlay={{ analysis: overlayAnalysis, visible: isOverlayVisible, onSelect: setOverlayAnalysisId, onToggle: setIsOverlayVisible }}
              onOpenAnalysis={onOpenAnalysis}
              onDelete={() => deletePlot.mutate(selectedPlot.id)}
              deleteState={{ isPending: deletePlot.isPending, error: deletePlot.error }}
              onClose={() => onSelectPlot(null)}
            />
          ) : (
            <section className="card">
              <h2>Área</h2>
              <EmptyState title="Nenhuma área selecionada">
                Clique em um polígono no mapa, em um nome abaixo dele, ou use “Desenhar área”. O painel da área mostra a série histórica, os indicadores e a projeção.
              </EmptyState>
            </section>
          )}
          <UploadForm types={types.data ?? []} onSubmit={upload.mutate} isPending={upload.isPending} error={upload.error} />
        </div>
      </div>
    </>
  );
}

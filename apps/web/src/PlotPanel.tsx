import { useId, useState } from "react";

import type { Analysis, Plot, PlotInsights, PlotSettings } from "./api";
import { ConfirmButton } from "./components/ConfirmButton";
import { EmptyState } from "./components/EmptyState";
import { fmtDateTime, fmtNumber, fmtValue } from "./format";
import { ANALYSIS_TYPE_BY_KIND, KIND_LABEL } from "./kinds";
import { PlotAnalysesList, type OverlayControl } from "./PlotAnalysesList";
import { PlotSettingsForm } from "./PlotSettingsForm";
import { PlotTypeSection } from "./PlotTypeSection";
import { PlotUploadForm } from "./PlotUploadForm";
import { ReservoirSection } from "./ReservoirSection";

interface MutationState {
  readonly isPending: boolean;
  readonly error: Error | null;
}

interface PlotPanelProps {
  readonly plot: Plot;
  readonly insights: PlotInsights | undefined;
  readonly insightsError: Error | null;
  readonly analyses: readonly Analysis[];
  /** Recebe o tipo de análise que corresponde ao tipo da área. */
  readonly onAnalyze: (type: string) => void;
  readonly analyzeState: MutationState;
  readonly onSaveSettings: (settings: PlotSettings) => void;
  readonly settingsState: MutationState;
  readonly overlay: OverlayControl;
  readonly onOpenAnalysis: (id: string) => void;
  readonly onDelete: () => void;
  readonly deleteState: MutationState;
  readonly onClose: () => void;
}

export function PlotPanel(props: PlotPanelProps) {
  const { plot, insights, insightsError, analyses, onAnalyze, analyzeState, onSaveSettings, settingsState, overlay, onOpenAnalysis, onDelete, deleteState, onClose } = props;
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const settingsId = useId();

  const analysisType = ANALYSIS_TYPE_BY_KIND[plot.kind];
  const typeInsights = insights?.byType[analysisType];
  const hasData = (typeInsights?.series.length ?? 0) > 0;
  const reference = typeInsights?.latestReference;
  const suspect = typeInsights?.suspect ?? [];

  return (
    <section className="card" aria-label={`Área ${plot.name}`} data-kind={plot.kind}>
      <div className="panel-head">
        <div>
          <h2>{plot.name}</h2>
          <p className="kind-line">
            <span className="type-dot" aria-hidden="true" />
            <span>{KIND_LABEL[plot.kind]}</span>
            <span className="muted"> · {fmtNumber(plot.areaHa)} ha</span>
          </p>
        </div>
        <button type="button" className="btn btn--ghost btn--small" onClick={onClose}>
          Fechar
        </button>
      </div>

      <div className="panel-actions">
        <div>
          <button type="button" className="btn btn--primary" disabled={analyzeState.isPending} onClick={() => onAnalyze(analysisType)}>
            {analyzeState.isPending ? "Capturando imagem..." : "Nova leitura"}
          </button>
          <p className="muted small">Captura a imagem de satélite da área e analisa de novo.</p>
        </div>
        <PlotUploadForm plot={plot} />
        {analyzeState.error && (
          <p role="alert" className="error">
            Não foi possível iniciar a leitura: {analyzeState.error.message}
          </p>
        )}
      </div>

      {insightsError && (
        <EmptyState title="Indicadores indisponíveis">Não foi possível carregar a série desta área: {insightsError.message}</EmptyState>
      )}

      {reference && (
        <p className="notice" role="note">
          A análise de {fmtDateTime(reference.at)} devolveu uma referência de {fmtValue(reference.value, reference.unit)}, que não é medida. Ela fica no
          histórico, fora da leitura mensal e dos indicadores. Abra a análise para ver o motivo.
        </p>
      )}

      {suspect.length > 0 && (
        <div className="notice" role="note">
          <p>
            {suspect.length === 1 ? "Uma leitura não passou" : `${suspect.length} leituras não passaram`} na conferência de sanidade e
            {suspect.length === 1 ? " ficou" : " ficaram"} fora da leitura mensal e dos indicadores. Confira a imagem antes de agir.
          </p>
          <ul>
            {suspect.slice(-3).map((s) => (
              <li key={s.analysisId}>
                {fmtDateTime(s.at)}: {fmtValue(s.value, s.unit)}, {s.reason}.
              </li>
            ))}
          </ul>
        </div>
      )}

      {insights && !hasData && (
        <EmptyState title="Ainda sem leituras">Faça a primeira leitura, por satélite ou enviando a imagem do mês, para começar o histórico desta área.</EmptyState>
      )}

      {typeInsights && hasData && plot.kind === "reservoir" && (
        <ReservoirSection plotId={plot.id} name={plot.name} capacityM3={insights?.settings.poolCapacityM3 ?? null} insights={typeInsights} />
      )}
      {typeInsights && hasData && plot.kind === "eucalyptus" && <PlotTypeSection name={plot.name} type={analysisType} insights={typeInsights} />}

      <div className="panel-secondary">
        <PlotAnalysesList analyses={analyses.slice(0, 5)} overlay={overlay} onOpen={onOpenAnalysis} />

        <div>
          <button type="button" className="disclosure muted small" aria-expanded={isSettingsOpen} aria-controls={settingsId} onClick={() => setIsSettingsOpen((open) => !open)}>
            Configurações da área
          </button>
          <div id={settingsId} hidden={!isSettingsOpen} style={{ paddingTop: 12 }}>
            <PlotSettingsForm kind={plot.kind} settings={insights?.settings ?? plot.settings ?? {}} onSave={onSaveSettings} isPending={settingsState.isPending} error={settingsState.error} />
          </div>
        </div>
      </div>

      <ConfirmButton
        label="Excluir área"
        question={`Excluir “${plot.name}” e todas as suas análises?`}
        errorPrefix="Não foi possível excluir a área"
        onConfirm={onDelete}
        isPending={deleteState.isPending}
        error={deleteState.error}
      />
    </section>
  );
}

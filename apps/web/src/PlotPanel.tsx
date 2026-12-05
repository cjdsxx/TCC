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
  readonly onSaveSettings: (settings: PlotSettings) => void;
  readonly settingsState: MutationState;
  readonly overlay: OverlayControl;
  readonly onOpenAnalysis: (id: string) => void;
  readonly onDelete: () => void;
  readonly deleteState: MutationState;
  readonly onClose: () => void;
}

export function PlotPanel(props: PlotPanelProps) {
  const { plot, insights, insightsError, analyses, onSaveSettings, settingsState, overlay, onOpenAnalysis, onDelete, deleteState, onClose } = props;
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const settingsId = useId();

  const analysisType = ANALYSIS_TYPE_BY_KIND[plot.kind];
  const typeInsights = insights?.byType[analysisType];
  const hasData = (typeInsights?.series.length ?? 0) > 0;
  const reference = typeInsights?.latestReference;
  const suspect = typeInsights?.suspect ?? [];
  const pending = typeInsights?.pending ?? null;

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
        <PlotUploadForm plot={plot} />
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
            {suspect.length === 1 ? "Uma leitura não passou" : `${suspect.length} leituras não passaram`} na verificação de plausibilidade e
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

      {pending && (
        <p className="notice" role="note">
          A leitura de {fmtDateTime(pending.at)}, {fmtValue(pending.value, pending.unit)}, {pending.reason}. Até lá ela fica fora da leitura mensal e
          dos indicadores. Envie uma nova imagem ou verifique em campo.
        </p>
      )}

      {insights && !hasData && (
        <EmptyState title="Ainda sem leituras">Envie a imagem do mês, com a data dela, para começar o histórico desta área.</EmptyState>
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

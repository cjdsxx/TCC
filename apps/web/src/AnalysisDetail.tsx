import type { Analysis, Plot } from "./api";
import { ConfirmButton } from "./components/ConfirmButton";
import { StatusBadge } from "./components/StatusBadge";
import { fmtDate, fmtDateTime, fmtNumber, fmtValue, metricLabel, typeLabel } from "./format";

interface AnalysisDetailProps {
  readonly analysis: Analysis;
  readonly plot: Plot | undefined;
  readonly onDelete: () => void;
  readonly deleteState: { readonly isPending: boolean; readonly error: Error | null };
}

export function AnalysisDetail({ analysis, plot, onDelete, deleteState }: AnalysisDetailProps) {
  const overlay = analysis.result?.overlay_png_base64;
  const src = overlay ? `data:image/png;base64,${overlay}` : analysis.imageUrl;
  const detections = analysis.result?.detections ?? [];
  const summary = analysis.result?.summary;
  const warnings = analysis.result?.warnings ?? [];
  const scored = detections.filter((d) => d.score !== undefined);
  const isGapList = detections.length > 0 && detections.every((d) => d.label === "falha");

  return (
    <section className="card" aria-label="Detalhe da análise">
      <div className="card-head">
        <h2>
          {typeLabel(analysis.type)}
          {plot && <span className="muted"> · {plot.name}</span>}
        </h2>
        <StatusBadge kind="analysis" status={analysis.status} />
      </div>
      <p className="muted small">
        {analysis.takenAt && `Imagem de ${fmtDate(analysis.takenAt)}. `}
        Enviada em {fmtDateTime(analysis.createdAt)}
        {analysis.finishedAt && `, concluída em ${fmtDateTime(analysis.finishedAt)}`}
      </p>

      <img className="detail-img" src={src} alt={`Imagem da análise de ${typeLabel(analysis.type)}${overlay ? " com as detecções sobrepostas" : ""}`} />

      {summary && (
        <dl className="detail-meta">
          <div>
            <dt>{metricLabel(summary.metric, summary.basis)}</dt>
            <dd>
              {fmtValue(summary.value, summary.unit)}
              {/* Margem de erro é de medida; a referência não mediu nada */}
              {summary.error !== undefined && summary.basis !== "reference" && <span className="muted small"> ± {fmtNumber(summary.error)}</span>}
              {analysis.result?.source && <span className="muted small"> · fonte: {analysis.result.source}</span>}
            </dd>
          </div>
          {/* Uma região só (a lâmina d'água) não é contagem */}
          {(isGapList || detections.length > 1) && (
            <div>
              <dt>{isGapList ? "Falhas de plantio" : "Detecções contadas"}</dt>
              <dd>{fmtNumber(detections.length)}</dd>
            </div>
          )}
          {scored.length > 0 && (
            <div>
              <dt>Confiança média</dt>
              <dd>{fmtNumber((scored.reduce((sum, d) => sum + (d.score ?? 0), 0) / scored.length) * 100)}%</dd>
            </div>
          )}
        </dl>
      )}

      {warnings.length > 0 && (
        <ul className="muted small" aria-label="Avisos do modelo">
          {warnings.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      )}

      {analysis.error && (
        <p role="alert" className="error">
          {analysis.error}
        </p>
      )}

      {/* Análises de talhão saem junto com o talhão; só a avulsa precisa de exclusão própria */}
      {analysis.plotId === null && (
        <ConfirmButton
          label="Excluir análise"
          question="Excluir esta análise e a imagem enviada?"
          errorPrefix="Não foi possível excluir a análise"
          onConfirm={onDelete}
          isPending={deleteState.isPending}
          error={deleteState.error}
        />
      )}
    </section>
  );
}

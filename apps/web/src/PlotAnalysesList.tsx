import type { Analysis } from "./api";
import { StatusBadge } from "./components/StatusBadge";
import { fmtDateTime, fmtNumber, typeLabel } from "./format";

export interface OverlayControl {
  /** Análise cujo overlay está (ou estaria) no mapa; null quando nenhuma tem overlay. */
  readonly analysis: Analysis | null;
  readonly visible: boolean;
  readonly onSelect: (id: string) => void;
  readonly onToggle: (visible: boolean) => void;
}

interface PlotAnalysesListProps {
  readonly analyses: readonly Analysis[];
  readonly overlay: OverlayControl;
  readonly onOpen: (id: string) => void;
}

function detectionsLabel(analysis: Analysis): string {
  const count = analysis.result?.detections?.length;
  return count === undefined ? "" : ` (${fmtNumber(count)} ${count === 1 ? "detecção" : "detecções"})`;
}

export function PlotAnalysesList({ analyses, overlay, onOpen }: PlotAnalysesListProps) {
  if (analyses.length === 0) return null;

  return (
    <div>
      <div className="panel-head">
        <h3 className="muted small">Últimas análises</h3>
        {overlay.analysis && (
          <label className="check">
            <input type="checkbox" checked={overlay.visible} onChange={(event) => overlay.onToggle(event.currentTarget.checked)} />
            Mostrar detecções no mapa{detectionsLabel(overlay.analysis)}
          </label>
        )}
      </div>
      <ul className="recent-list" aria-label="Últimas análises">
        {analyses.map((a) => (
          <li key={a.id}>
            <button type="button" className="recent-item" aria-current={a.id === overlay.analysis?.id ? "true" : undefined} onClick={() => overlay.onSelect(a.id)}>
              <span>{typeLabel(a.type)}</span>
              <StatusBadge kind="analysis" status={a.status} />
              <span className="muted small">{fmtDateTime(a.createdAt)}</span>
            </button>
            <button type="button" className="btn btn--ghost btn--small" onClick={() => onOpen(a.id)} aria-label={`Abrir análise de ${typeLabel(a.type)} de ${fmtDateTime(a.createdAt)}`}>
              Abrir
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

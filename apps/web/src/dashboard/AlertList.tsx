import type { PlotAlert } from "../api";
import { EmptyState } from "../components/EmptyState";
import { StatusBadge } from "../components/StatusBadge";

export interface DashboardAlert extends PlotAlert {
  readonly plotId: string;
  readonly plotName: string;
}

interface AlertListProps {
  readonly alerts: readonly DashboardAlert[];
  readonly unavailable: boolean;
  readonly onOpenPlot: (id: string) => void;
}

/** Alertas por gravidade (crítico antes de atenção), cada um com a frase de ação e "Ver área". */
export function AlertList({ alerts, unavailable, onOpenPlot }: AlertListProps) {
  const sorted = [...alerts].sort((a, b) => Number(b.level === "bad") - Number(a.level === "bad"));

  return (
    <section className="card" aria-labelledby="alerts-title">
      <div className="card-head">
        <h2 id="alerts-title">Alertas</h2>
        <p>O que mudou e o que fazer, por área.</p>
      </div>
      {sorted.length === 0 ? (
        <EmptyState title={unavailable ? "Indicadores indisponíveis" : "Sem alertas"}>
          {unavailable ? "O servidor de indicadores não respondeu. Tente novamente em instantes." : "Nenhuma área ultrapassou os limites configurados neste mês."}
        </EmptyState>
      ) : (
        <ul className="alert-list">
          {sorted.map((a) => (
            <li key={`${a.plotId}-${a.type}-${a.message}`} className={`alert alert--${a.level}`}>
              <StatusBadge kind="indicator" status={a.level} />
              <span className="alert-body">
                <span className="alert-plot">{a.plotName}</span> {a.message}
              </span>
              <button type="button" className="btn btn--ghost btn--small" onClick={() => onOpenPlot(a.plotId)} aria-label={`Ver ${a.plotName}`}>
                Ver área
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

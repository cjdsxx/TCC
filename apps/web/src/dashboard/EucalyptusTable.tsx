import { Sparkline } from "../components/Sparkline";
import { StatusBadge } from "../components/StatusBadge";
import { fmtDelta, fmtMetric } from "../format";
import type { EucalyptusRow } from "./summary";

interface EucalyptusTableProps {
  readonly rows: readonly EucalyptusRow[];
  readonly onOpenPlot: (id: string) => void;
}

const dash = <span className="muted">—</span>;

export function EucalyptusTable({ rows, onOpenPlot }: EucalyptusTableProps) {
  return (
    <div className="card table-wrap">
      <table aria-label="Talhões de eucalipto">
        <thead>
          <tr>
            <th scope="col">Talhão</th>
            <th scope="col" className="num">Árvores</th>
            <th scope="col" className="num">Δ vs mês anterior</th>
            <th scope="col">Falhas de plantio</th>
            <th scope="col" className="num">Madeira estimada</th>
            <th scope="col">Evolução</th>
            <th scope="col">
              <span className="visually-hidden">Ações</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.plotId}>
              <th scope="row">{r.name}</th>
              {r.comparison === null ? (
                <td colSpan={5}>
                  <span className="muted small">Sem leituras ainda.</span>
                </td>
              ) : (
                <>
                  <td className="num">{fmtMetric(r.comparison.current.value, "")}</td>
                  <td className="num">
                    {r.comparison.previous && r.comparison.delta !== null ? (
                      <span className="gap-cell">
                        {fmtDelta(r.comparison.delta, "")}
                        {r.changeStatus && r.changeStatus !== "ok" && <StatusBadge kind="indicator" status={r.changeStatus} />}
                      </span>
                    ) : (
                      dash
                    )}
                  </td>
                  <td>
                    {r.gapPct === null || r.gapStatus === null ? (
                      dash
                    ) : (
                      <span className="gap-cell">
                        {fmtMetric(r.gapPct, "%")} <StatusBadge kind="indicator" status={r.gapStatus} />
                      </span>
                    )}
                  </td>
                  <td className="num">{r.woodM3 === null ? dash : fmtMetric(r.woodM3, "m³")}</td>
                  <td>
                    <Sparkline values={r.monthly.map((p) => p.value)} label={`Árvores por mês em ${r.name}`} />
                  </td>
                </>
              )}
              <td>
                <button type="button" className="btn btn--ghost btn--small" onClick={() => onOpenPlot(r.plotId)} aria-label={`Ver ${r.name}`}>
                  Ver área
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

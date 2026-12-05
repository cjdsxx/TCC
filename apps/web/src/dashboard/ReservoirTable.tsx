import { useQueries } from "@tanstack/react-query";

import { StatusBadge } from "../components/StatusBadge";
import { fmtDelta, fmtMetric, fmtNumber } from "../format";
import { weatherQuery } from "../queries";
import type { ReservoirRow } from "./summary";

interface ReservoirTableProps {
  readonly rows: readonly ReservoirRow[];
  readonly onOpenPlot: (id: string) => void;
}

const dash = <span className="muted">—</span>;

/** A faixa, e não o número: nos experimentos, a data errou por meses. */
function monthsToEmptyText(months: number | null): string {
  if (months === null) return "sem previsão";
  if (months < 1) return "em menos de 1 mês";
  return months < 3 ? "em 1 a 3 meses" : "em mais de 3 meses";
}

export function ReservoirTable({ rows, onOpenPlot }: ReservoirTableProps) {
  const weather = useQueries({ queries: rows.map((r) => weatherQuery(r.plotId)) });

  return (
    <div className="card table-wrap">
      <table aria-label="Reservatórios">
        <thead>
          <tr>
            <th scope="col">Reservatório</th>
            <th scope="col">Nível</th>
            <th scope="col" className="num">Δ vs mês anterior</th>
            <th scope="col">Esvazia</th>
            <th scope="col" className="num">Chuva 7 dias</th>
            <th scope="col">
              <span className="visually-hidden">Ações</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const w = weather[i];
            return (
              <tr key={r.plotId}>
                <th scope="row">{r.name}</th>
                {r.comparison === null || r.fillPct === null ? (
                  <td colSpan={4}>
                    <span className="muted small">Sem leituras ainda.</span>
                  </td>
                ) : (
                  <>
                    <td>
                      <span className="level-cell">
                        <span className="level-bar" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(r.fillPct)} aria-label={`Nível de ${r.name}`}>
                          <span className={`level-fill level-fill--${r.status ?? "info"}`} style={{ width: `${Math.min(r.fillPct, 100)}%` }} />
                        </span>
                        <span className="level-pct">{fmtMetric(r.fillPct, "%")}</span>
                        {r.status && <StatusBadge kind="indicator" status={r.status} />}
                      </span>
                    </td>
                    <td className="num">
                      {r.comparison.previous && r.comparison.delta !== null ? (
                        fmtDelta(r.comparison.delta, "m³")
                      ) : (
                        dash
                      )}
                    </td>
                    <td>
                      <span className="gap-cell">
                        {monthsToEmptyText(r.monthsToEmpty)}
                        {r.monthsStatus && r.monthsStatus !== "ok" && <StatusBadge kind="indicator" status={r.monthsStatus} />}
                      </span>
                    </td>
                    <td className="num">
                      {w?.data ? (
                        <span className="stack-cell">
                          {fmtNumber(w.data.next7Mm)} mm
                          {w.data.expectedGainNext7M3 !== null && <span className="muted small">+{fmtNumber(Math.round(w.data.expectedGainNext7M3))} m³</span>}
                        </span>
                      ) : w?.isError ? (
                        <span className="muted small">sem dado</span>
                      ) : (
                        dash
                      )}
                    </td>
                  </>
                )}
                <td>
                  <button type="button" className="btn btn--ghost btn--small" onClick={() => onOpenPlot(r.plotId)} aria-label={`Ver ${r.name}`}>
                    Ver área
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

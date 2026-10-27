import type { MonthlyPoint } from "./api";
import { fmtDelta, fmtMetric } from "./format";
import { fmtMonth } from "./months";

export interface ChangeLabels {
  readonly up: string;
  readonly down: string;
}

interface MonthlyTableProps {
  readonly monthly: readonly MonthlyPoint[];
  readonly unit: string;
  readonly labels: ChangeLabels;
}

function observation(delta: number | null, labels: ChangeLabels): string {
  if (delta === null) return "Primeira leitura";
  if (delta > 0) return labels.up;
  return delta < 0 ? labels.down : "Estável";
}

/** Mês, valor, Δ vs anterior e observação; mês mais recente primeiro. */
export function MonthlyTable({ monthly, unit, labels }: MonthlyTableProps) {
  const rows = monthly.map((p, i) => ({ ...p, delta: i === 0 ? null : p.value - (monthly[i - 1]?.value ?? 0) })).reverse();
  if (rows.length === 0) return null;

  return (
    <div className="table-wrap monthly-table">
      <table aria-label="Leituras mensais">
        <thead>
          <tr>
            <th scope="col">Mês</th>
            <th scope="col" className="num">
              Valor
            </th>
            <th scope="col" className="num">
              Δ vs mês anterior
            </th>
            <th scope="col">Observação</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.month}>
              <th scope="row">{fmtMonth(r.month)}</th>
              <td className="num">{fmtMetric(r.value, unit)}</td>
              <td className="num">{r.delta === null ? <span className="muted">—</span> : fmtDelta(r.delta, unit)}</td>
              <td>{observation(r.delta, labels)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

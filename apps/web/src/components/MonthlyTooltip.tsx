import type { TooltipContentProps } from "recharts";

import { fmtMetric } from "../format";
import { fmtMonth } from "../months";
import type { MonthlySeries } from "./monthlyRows";

export interface Threshold {
  readonly value: number;
  readonly label: string;
}

type MonthlyTooltipProps = TooltipContentProps & {
  readonly series: readonly MonthlySeries[];
  readonly unit: string;
};

/** Mês por extenso e um valor por série; a projeção aparece só nos meses sem medida. */
export function MonthlyTooltip({ active, payload, label, series, unit }: MonthlyTooltipProps) {
  if (!active || !payload?.length || typeof label !== "string") return null;
  const measuredKeys = new Set(payload.filter((e) => typeof e.value === "number" && !String(e.dataKey).endsWith(":f")).map((e) => String(e.dataKey)));
  const entries = payload.filter((e) => {
    if (typeof e.value !== "number") return false;
    const key = String(e.dataKey);
    return !key.endsWith(":f") || !measuredKeys.has(key.slice(0, -2));
  });
  if (entries.length === 0) return null;

  return (
    <div className="chart-tooltip">
      <span className="muted">{fmtMonth(label)}</span>
      {entries.map((e) => {
        const key = String(e.dataKey);
        const isForecast = key.endsWith(":f");
        const name = series.find((s) => s.id === (isForecast ? key.slice(0, -2) : key))?.name ?? key;
        return (
          <span key={key}>
            {series.length > 1 || isForecast ? `${name}${isForecast ? " (projeção)" : ""}: ` : ""}
            <strong>{fmtMetric(Number(e.value), unit)}</strong>
          </span>
        );
      })}
    </div>
  );
}

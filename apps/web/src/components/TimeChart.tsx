import { CartesianGrid, Line, LineChart, ReferenceLine, Tooltip, XAxis, YAxis, type TooltipContentProps } from "recharts";

import type { TimePoint } from "../dashboard/summary";
import { fmtDate, fmtShortDate, fmtNumber, fmtValue } from "../format";

export interface Threshold {
  readonly value: number;
  readonly label: string;
}

interface TimeChartProps {
  readonly points: readonly TimePoint[];
  readonly unit: string;
  /** Faixa fixa do eixo y; omitido, o Recharts escolhe. */
  readonly domain?: readonly [number, number | "auto"];
  readonly thresholds?: readonly Threshold[];
  readonly height?: number;
}

function ChartTooltip({ active, payload, label }: TooltipContentProps) {
  const entry = payload?.[0];
  if (!active || !entry || typeof entry.value !== "number" || typeof label !== "number") return null;
  return (
    <div className="chart-tooltip">
      <span className="muted">{fmtDate(label)}</span>
      <strong>{fmtValue(entry.value, typeof entry.unit === "string" ? entry.unit : "")}</strong>
    </div>
  );
}

/** Uma série no tempo, sem legenda: o título da seção nomeia a série. */
export function TimeChart({ points, unit, domain, thresholds = [], height = 200 }: TimeChartProps) {
  return (
    <div className="chart" style={{ height }}>
      <LineChart responsive width="100%" height={height} data={[...points]} margin={{ top: 12, right: 16, bottom: 4, left: 0 }}>
        <CartesianGrid vertical={false} strokeWidth={1} />
        <XAxis dataKey="t" type="number" domain={["dataMin", "dataMax"]} padding={{ left: 16, right: 16 }} tickFormatter={fmtShortDate} tickLine={false} axisLine={false} tickMargin={8} minTickGap={32} />
        <YAxis width="auto" domain={domain ? [...domain] : ["auto", "auto"]} tickFormatter={(v: number) => (unit === "%" ? `${fmtNumber(v)}%` : fmtNumber(v))} tickLine={false} axisLine={false} tickCount={5} />
        <Tooltip content={ChartTooltip} cursor={{ stroke: "var(--line-strong)" }} isAnimationActive={false} />
        {thresholds.map((th) => (
          <ReferenceLine
            key={th.label}
            y={th.value}
            stroke="var(--ink-3)"
            strokeDasharray="2 3"
            label={{ value: th.label, position: "insideTopRight", fill: "var(--ink-2)", fontSize: 11 }}
          />
        ))}
        <Line dataKey="value" unit={unit} type="linear" stroke="var(--series)" strokeWidth={2} dot={{ r: 4, fill: "var(--series)", stroke: "var(--surface)", strokeWidth: 2 }} activeDot={{ r: 5 }} isAnimationActive={false} />
      </LineChart>
    </div>
  );
}

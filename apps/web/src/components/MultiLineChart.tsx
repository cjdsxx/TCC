import { CartesianGrid, Line, LineChart, ReferenceLine, Tooltip, XAxis, YAxis, type TooltipContentProps } from "recharts";

import type { TimePoint } from "../dashboard/summary";
import { fmtDate, fmtShortDate, fmtNumber } from "../format";
import type { Threshold } from "./TimeChart";

export interface ChartSeries {
  readonly id: string;
  readonly name: string;
  readonly points: readonly TimePoint[];
}

interface MultiLineChartProps {
  readonly series: readonly ChartSeries[];
  readonly unit: string;
  readonly domain?: readonly [number, number | "auto"];
  readonly thresholds?: readonly Threshold[];
  readonly height?: number;
}

// Paleta categórica: azul do reservatório primeiro, depois matizes distantes entre si e dos status (verde/âmbar/vermelho)
const COLORS = ["#2a78d6", "#8e5bd6", "#0f9d8f", "#d64f8e", "#6b7f1a", "#b5651d"] as const;

export function seriesColor(index: number): string {
  return COLORS[index % COLORS.length] ?? COLORS[0];
}

function ChartTooltip({ active, payload, label }: TooltipContentProps) {
  if (!active || !payload?.length || typeof label !== "number") return null;
  return (
    <div className="chart-tooltip">
      <span className="muted">{fmtDate(label)}</span>
      {payload.map((entry) =>
        typeof entry.value === "number" ? (
          <span key={String(entry.name)} style={{ color: entry.color }}>
            {String(entry.name)}: <strong>{fmtNumber(entry.value)}{typeof entry.unit === "string" ? entry.unit : ""}</strong>
          </span>
        ) : null,
      )}
    </div>
  );
}

/** Uma linha por série, cada uma com seus próprios instantes; legenda abaixo. */
export function MultiLineChart({ series, unit, domain, thresholds = [], height = 200 }: MultiLineChartProps) {
  return (
    <div>
      <div className="chart" style={{ height }}>
        <LineChart responsive width="100%" height={height} margin={{ top: 12, right: 16, bottom: 4, left: 0 }}>
          <CartesianGrid vertical={false} strokeWidth={1} />
          <XAxis dataKey="t" type="number" domain={["dataMin", "dataMax"]} padding={{ left: 16, right: 16 }} tickFormatter={fmtShortDate} tickLine={false} axisLine={false} tickMargin={8} minTickGap={32} />
          <YAxis width="auto" domain={domain ? [...domain] : ["auto", "auto"]} tickFormatter={(v: number) => (unit === "%" ? `${fmtNumber(v)}%` : fmtNumber(v))} tickLine={false} axisLine={false} tickCount={5} />
          <Tooltip content={ChartTooltip} cursor={{ stroke: "var(--line-strong)" }} isAnimationActive={false} />
          {thresholds.map((th) => (
            <ReferenceLine key={th.label} y={th.value} stroke="var(--ink-3)" strokeDasharray="2 3" label={{ value: th.label, position: "insideTopRight", fill: "var(--ink-2)", fontSize: 11 }} />
          ))}
          {series.map((s, i) => (
            <Line key={s.id} data={[...s.points]} dataKey="value" name={s.name} unit={unit} type="linear" stroke={seriesColor(i)} strokeWidth={2} dot={{ r: 3, fill: seriesColor(i), stroke: "var(--surface)", strokeWidth: 2 }} activeDot={{ r: 5 }} isAnimationActive={false} />
          ))}
        </LineChart>
      </div>
      <ul className="chart-legend" aria-label="Legenda">
        {series.map((s, i) => (
          <li key={s.id}>
            <span className="legend-key" style={{ borderTopColor: seriesColor(i) }} aria-hidden="true" />
            {s.name}
          </li>
        ))}
      </ul>
    </div>
  );
}

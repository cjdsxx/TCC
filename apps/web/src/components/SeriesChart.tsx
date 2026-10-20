import { CartesianGrid, Line, LineChart, ReferenceLine, Tooltip, XAxis, YAxis, type TooltipContentProps } from "recharts";

import type { TypeInsights } from "../api";
import { fmtDate, fmtShortDate, fmtNumber, fmtValue } from "../format";

interface SeriesChartProps {
  readonly type: string;
  readonly insights: TypeInsights;
}

interface ChartPoint {
  readonly t: number;
  readonly value: number | null;
  readonly projected: number | null;
}

function buildPoints(insights: TypeInsights): ChartPoint[] {
  const points: ChartPoint[] = insights.series.map((p) => ({ t: Date.parse(p.at), value: p.value, projected: null }));
  const reachesAt = insights.projection?.reachesAt;
  const last = points[points.length - 1];
  if (!reachesAt || !last || !insights.projection) return points;
  // A projeção parte do último ponto medido e vai, tracejada, até o alvo.
  return [
    ...points.slice(0, -1),
    { ...last, projected: last.value },
    { t: Date.parse(reachesAt), value: null, projected: insights.projection.targetValue },
  ];
}

function ChartTooltip({ active, payload, label }: TooltipContentProps) {
  if (!active || !payload || typeof label !== "number") return null;
  const entry = payload.find((p) => typeof p.value === "number");
  if (!entry || typeof entry.value !== "number") return null;
  const unit = typeof entry.unit === "string" ? entry.unit : "";
  return (
    <div className="chart-tooltip">
      <span className="muted">{fmtDate(label)}</span>
      <strong>
        {entry.dataKey === "projected" ? "Projeção: " : ""}
        {fmtValue(entry.value, unit)}
      </strong>
    </div>
  );
}

export function SeriesChart({ type, insights }: SeriesChartProps) {
  const data = buildPoints(insights);
  const unit = insights.latest?.unit ?? "";
  const projection = insights.projection;

  return (
    <div data-type={type}>
      <div className="chart">
        <LineChart responsive width="100%" height={220} data={data} margin={{ top: 12, right: 16, bottom: 4, left: 0 }}>
          <CartesianGrid vertical={false} strokeWidth={1} />
          <XAxis dataKey="t" type="number" domain={["dataMin", "dataMax"]} padding={{ left: 16, right: 16 }} tickFormatter={fmtShortDate} tickLine={false} axisLine={false} tickMargin={8} minTickGap={32} />
          <YAxis width="auto" domain={["auto", "auto"]} tickFormatter={fmtNumber} tickLine={false} axisLine={false} tickCount={4} />
          <Tooltip content={ChartTooltip} cursor={{ stroke: "var(--line-strong)" }} isAnimationActive={false} />
          {projection && (
            <ReferenceLine y={projection.targetValue} ifOverflow="extendDomain" stroke="var(--ink-3)" strokeWidth={1} />
          )}
          <Line
            dataKey="value"
            unit={unit}
            type="linear"
            stroke="var(--series)"
            strokeWidth={2}
            dot={{ r: 4, fill: "var(--series)", stroke: "var(--surface)", strokeWidth: 2 }}
            activeDot={{ r: 5 }}
            isAnimationActive={false}
          />
          <Line
            dataKey="projected"
            unit={unit}
            stroke="var(--series)"
            strokeWidth={2}
            strokeDasharray="5 4"
            dot={false}
            activeDot={false}
            connectNulls
            isAnimationActive={false}
          />
        </LineChart>
      </div>
      <ul className="chart-legend">
        <li>
          <span className="legend-key" /> Medido
        </li>
        {projection?.reachesAt && (
          <li>
            <span className="legend-key legend-key--dashed" /> Projeção
          </li>
        )}
        {projection && (
          <li>
            <span className="legend-key legend-key--target" /> {projection.targetLabel}
          </li>
        )}
      </ul>
    </div>
  );
}

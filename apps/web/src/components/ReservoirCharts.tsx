import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, Tooltip, XAxis, YAxis, type TooltipContentProps } from "recharts";

import type { RainDay, SeriesPoint } from "../api";
import { fmtDate, fmtNumber, fmtShortDate, fmtValue, rainDayTime } from "../format";

interface ReservoirChartsProps {
  readonly series: readonly SeriesPoint[];
  /** null quando a chuva não pôde ser carregada: só o volume aparece. */
  readonly rain: readonly RainDay[] | null;
}

/** Mesma largura de eixo y nos dois gráficos para as datas ficarem alinhadas na vertical. */
const Y_AXIS_WIDTH = 56;
const MARGIN = { top: 12, right: 16, bottom: 4, left: 0 } as const;

interface RainPoint {
  readonly t: number;
  readonly measured: number | null;
  readonly forecast: number | null;
}

function VolumeTooltip({ active, payload, label }: TooltipContentProps) {
  const entry = payload?.[0];
  if (!active || !entry || typeof entry.value !== "number" || typeof label !== "number") return null;
  return (
    <div className="chart-tooltip">
      <span className="muted">{fmtDate(label)}</span>
      <strong>{fmtValue(entry.value, "m³")}</strong>
    </div>
  );
}

function RainTooltip({ active, payload, label }: TooltipContentProps) {
  const entry = payload?.find((p) => typeof p.value === "number");
  if (!active || !entry || typeof entry.value !== "number" || typeof label !== "number") return null;
  return (
    <div className="chart-tooltip">
      <span className="muted">
        {fmtDate(label)}
        {entry.dataKey === "forecast" ? " (previsão)" : ""}
      </span>
      <strong>{fmtValue(entry.value, "mm")}</strong>
    </div>
  );
}

/**
 * Volume em cima, chuva diária embaixo, no mesmo eixo de tempo. Dois gráficos em vez de um
 * com eixo duplo: m³ e mm não têm escala comum, e alinhar duas escalas num só plano sugere
 * uma correlação que o desenho inventou (skill dataviz, anti-padrão "dual axis").
 */
export function ReservoirCharts({ series, rain }: ReservoirChartsProps) {
  const volume = series.map((p) => ({ t: Date.parse(p.at), value: p.value }));
  const rainPoints: RainPoint[] = (rain ?? []).map((d) => ({
    t: rainDayTime(d.date),
    measured: d.forecast ? null : d.precipitationMm,
    forecast: d.forecast ? d.precipitationMm : null,
  }));
  const times = [...volume.map((p) => p.t), ...rainPoints.map((p) => p.t)];
  const domain: [number, number] = [Math.min(...times), Math.max(...times)];
  const today = Date.now();
  const xAxis = { dataKey: "t", type: "number", domain, scale: "time", tickLine: false, axisLine: false, tickMargin: 8, minTickGap: 40, tickFormatter: fmtShortDate } as const;

  return (
    <div className="reservoir-charts">
      <figure className="chart-figure">
        <figcaption>Volume de água (m³)</figcaption>
        <div className="chart" style={{ height: 190 }}>
          <LineChart responsive width="100%" height={190} data={volume} margin={MARGIN}>
            <CartesianGrid vertical={false} strokeWidth={1} />
            <XAxis {...xAxis} hide={rain !== null} />
            <YAxis width={Y_AXIS_WIDTH} domain={[0, "auto"]} tickFormatter={fmtNumber} tickLine={false} axisLine={false} tickCount={4} />
            <Tooltip content={VolumeTooltip} cursor={{ stroke: "var(--line-strong)" }} isAnimationActive={false} />
            <Line dataKey="value" type="linear" stroke="var(--series)" strokeWidth={2} dot={{ r: 4, fill: "var(--series)", stroke: "var(--surface)", strokeWidth: 2 }} activeDot={{ r: 5 }} isAnimationActive={false} />
          </LineChart>
        </div>
      </figure>

      {rain !== null && (
        <figure className="chart-figure">
          <figcaption>Chuva por dia (mm)</figcaption>
          <div className="chart" style={{ height: 120 }}>
            <BarChart responsive width="100%" height={120} data={rainPoints} margin={MARGIN} barGap={0}>
              <CartesianGrid vertical={false} strokeWidth={1} />
              <XAxis {...xAxis} />
              <YAxis width={Y_AXIS_WIDTH} tickFormatter={fmtNumber} tickLine={false} axisLine={false} tickCount={3} allowDecimals={false} />
              <Tooltip content={RainTooltip} cursor={{ fill: "var(--surface-2)" }} isAnimationActive={false} />
              <ReferenceLine x={today} stroke="var(--ink-3)" strokeDasharray="2 3" label={{ value: "hoje", position: "insideTopLeft", fill: "var(--ink-2)", fontSize: 11 }} />
              <Bar dataKey="measured" stackId="rain" barSize={4} fill="var(--rain)" radius={[2, 2, 0, 0]} isAnimationActive={false} />
              <Bar dataKey="forecast" stackId="rain" barSize={4} fill="var(--rain-forecast)" stroke="var(--rain)" strokeWidth={1} radius={[2, 2, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </div>
          <ul className="chart-legend">
            <li>
              <span className="legend-swatch legend-swatch--rain" /> Chuva medida
            </li>
            <li>
              <span className="legend-swatch legend-swatch--forecast" /> Previsão dos próximos 7 dias
            </li>
          </ul>
        </figure>
      )}
    </div>
  );
}

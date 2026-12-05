import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceArea, ReferenceDot, ReferenceLine, Tooltip, XAxis, YAxis, type AxisDomainItem } from "recharts";

import type { RainMonth } from "../forecast";
import { fmtNumber } from "../format";
import { fmtMonthShort } from "../months";
import { MonthlyTooltip, type Threshold } from "./MonthlyTooltip";
import { buildMonthRows, currentMonthOf, forecastKey, forecastRange, niceTicks, seriesColor, type MonthlySeries } from "./monthlyRows";

interface MonthlyChartProps {
  readonly series: readonly MonthlySeries[];
  readonly unit: string;
  readonly domain?: readonly [number, number | "auto"];
  readonly thresholds?: readonly Threshold[];
  readonly height?: number;
  /** Reservatório: chuva por mês, estimada pelo modelo da Open-Meteo, em barras num gráfico próprio abaixo (nunca eixo duplo). */
  readonly rain?: readonly RainMonth[] | null;
}

const Y_AXIS_WIDTH = 56;
const MARGIN = { top: 12, right: 16, bottom: 4, left: 0 } as const;

/**
 * Eixo X por mês, ponto do mês atual destacado, projeção tracejada sobre uma faixa
 * sombreada, limiares opcionais. Uma série usa a cor do tipo de área; várias, a paleta
 * categórica, com legenda.
 */
export function MonthlyChart({ series, unit, domain, thresholds = [], height = 220, rain = null }: MonthlyChartProps) {
  const rows = buildMonthRows(series);
  const rainRows = rain === null ? null : rows.map((r) => ({ month: r.month, mm: rain.find((m) => m.month === r.month)?.mm ?? null }));
  const current = currentMonthOf(series);
  const projected = forecastRange(series);
  const isSingle = series.length === 1;
  // Sem domínio fixo, o eixo cobre só a faixa medida com ticks redondos: a variação de poucos % fica visível
  const values = series.flatMap((s) => [...s.points, ...s.forecast].map((p) => p.value));
  const ticks = domain ? undefined : niceTicks(Math.min(...values), Math.max(...values));
  const yDomain: readonly [AxisDomainItem, AxisDomainItem] = domain ? [...domain] : ticks && ticks.length > 1 ? [ticks[0] ?? 0, ticks.at(-1) ?? 0] : ["auto", "auto"];
  const fmtY = (v: number) => (unit === "%" ? `${fmtNumber(v)}%` : fmtNumber(v));
  const xAxis = { dataKey: "month", type: "category", tickFormatter: fmtMonthShort, tickLine: false, axisLine: false, tickMargin: 8, interval: 0, padding: { left: 16, right: 16 } } as const;

  return (
    <div className="monthly-chart">
      <div className="chart" style={{ height }}>
        <LineChart responsive width="100%" height={height} data={rows} margin={{ ...MARGIN, bottom: rainRows === null ? MARGIN.bottom : 10 }}>
          <CartesianGrid vertical={false} strokeWidth={1} />
          <XAxis {...xAxis} hide={rainRows !== null} />
          <YAxis width={Y_AXIS_WIDTH} domain={yDomain} ticks={ticks} tickFormatter={fmtY} tickLine={false} axisLine={false} tickCount={5} />
          <Tooltip content={(p) => <MonthlyTooltip {...p} series={series} unit={unit} />} cursor={{ stroke: "var(--line-strong)" }} isAnimationActive={false} />
          {projected && <ReferenceArea x1={projected.from} x2={projected.to} fill="var(--surface-2)" fillOpacity={0.7} ifOverflow="visible" />}
          {thresholds.map((th) => (
            <ReferenceLine key={th.label} y={th.value} ifOverflow="extendDomain" stroke="var(--ink-3)" strokeDasharray="2 3" label={{ value: th.label, position: "insideBottomRight", fill: "var(--ink-2)", fontSize: 11 }} />
          ))}
          {series.map((s, i) => (
            <Line key={forecastKey(s.id)} dataKey={forecastKey(s.id)} stroke={isSingle ? "var(--ink-3)" : seriesColor(i)} strokeOpacity={isSingle ? 1 : 0.6} strokeWidth={2} strokeDasharray="5 4" dot={false} activeDot={false} isAnimationActive={false} />
          ))}
          {series.map((s, i) => (
            <Line key={s.id} dataKey={s.id} stroke={seriesColor(i)} strokeWidth={2} dot={{ r: 3, fill: seriesColor(i), stroke: "var(--surface)", strokeWidth: 2 }} activeDot={{ r: 5 }} isAnimationActive={false} />
          ))}
          {series.map((s, i) => {
            const value = s.points.find((p) => p.month === current)?.value;
            return value === undefined ? null : <ReferenceDot key={`${s.id}:now`} x={current ?? undefined} y={value} r={6} fill={seriesColor(i)} stroke="var(--surface)" strokeWidth={2} />;
          })}
        </LineChart>
      </div>

      {rainRows !== null && (
        <figure className="chart-figure">
          <figcaption>Chuva no mês, estimada por modelo meteorológico (mm)</figcaption>
          <div className="chart" style={{ height: 110 }}>
            <BarChart responsive width="100%" height={110} data={rainRows} margin={MARGIN}>
              <CartesianGrid vertical={false} strokeWidth={1} />
              <XAxis {...xAxis} />
              <YAxis width={Y_AXIS_WIDTH} tickFormatter={fmtNumber} tickLine={false} axisLine={false} tickCount={3} allowDecimals={false} />
              <Tooltip content={(p) => <MonthlyTooltip {...p} series={[{ id: "mm", name: "Chuva", points: [], forecast: [] }]} unit="mm" />} cursor={{ fill: "var(--surface-2)" }} isAnimationActive={false} />
              <Bar dataKey="mm" name="Chuva" fill="var(--rain)" barSize={14} radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </div>
        </figure>
      )}

      <ul className="chart-legend" aria-label="Legenda">
        {isSingle ? (
          <li>
            <span className="legend-key" aria-hidden="true" /> Medido
          </li>
        ) : (
          series.map((s, i) => (
            <li key={s.id}>
              <span className="legend-key" style={{ borderTopColor: seriesColor(i) }} aria-hidden="true" />
              {s.name}
            </li>
          ))
        )}
        {projected && (
          <li>
            <span className="legend-key legend-key--forecast" aria-hidden="true" /> Projeção
            <span className="legend-band" aria-hidden="true" /> próximos 3 meses
          </li>
        )}
      </ul>
    </div>
  );
}

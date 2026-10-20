import { z } from "zod";

export const plotSettingsSchema = z.object({
  expectedTreesPerHa: z.number().positive().optional(),
  woodVolumePerTreeM3: z.number().positive().optional(),
  irrigationM3PerDay: z.number().positive().optional(),
  poolCapacityM3: z.number().positive().optional(),
});
export type PlotSettings = z.infer<typeof plotSettingsSchema>;

/** Espaçamento 3×2 m: 10000 / 6 ≈ 1667 árvores por hectare. */
export const DEFAULT_TREES_PER_HA = 1667;
/**
 * Volume médio de madeira por árvore de eucalipto na idade de corte (~7 anos), em m³.
 * Derivado: IMA médio nacional de 41 m³/ha/ano em ciclo de ~7 anos (Embrapa Florestas,
 * https://www.embrapa.br/web/florestas/eucalipto/perguntas-e-respostas; 40,1 m³/ha/ano em
 * "Cultivo do Eucalipto", Embrapa 2014, https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1155567/1/EmbrapaCultivoDoEucalipto2014.pdf)
 * dá ~287 m³/ha; dividido por 1667 árvores/ha (espaçamento 3×2 m, o mais adotado segundo a mesma página) ≈ 0,17 m³.
 */
export const DEFAULT_WOOD_VOLUME_PER_TREE_M3 = 0.17;
const MS_PER_DAY = 86_400_000;

export interface TrendPoint {
  readonly at: Date;
  readonly value: number;
}

export interface Trend {
  readonly perDay: number;
  readonly intercept: number;
}

export interface SeriesPoint extends TrendPoint {
  readonly analysisId: string;
  readonly unit: string;
}

export type IndicatorStatus = "ok" | "warn" | "bad" | "info";

export interface Indicator {
  readonly key: string;
  readonly label: string;
  readonly value: number;
  readonly unit: string;
  readonly status: IndicatorStatus;
  readonly hint: string;
}

export interface TypeInsight {
  readonly series: readonly { analysisId: string; at: string; value: number; unit: string }[];
  readonly latest: { value: number; unit: string; at: string } | null;
  readonly trend: { perDay: number } | null;
  readonly projection: { targetValue: number; targetLabel: string; reachesAt: string | null } | null;
  readonly indicators: readonly Indicator[];
  readonly events?: readonly RefillEvent[];
}

/** Recarga: intervalo entre duas análises consecutivas em que o volume subiu. */
export interface RefillEvent {
  readonly from: string;
  readonly to: string;
  readonly gainedM3: number;
}

export interface TypeInsightInput {
  readonly type: string;
  readonly areaHa: number;
  readonly settings: PlotSettings;
  readonly series: readonly SeriesPoint[];
}

/** Regressão linear simples; x em dias desde o primeiro ponto, intercept é o valor da reta em x = 0. */
export function linearTrend(points: readonly TrendPoint[]): Trend | null {
  const first = points[0];
  if (!first || points.length < 2) return null;

  const xs = points.map((p) => (p.at.getTime() - first.at.getTime()) / MS_PER_DAY);
  const n = points.length;
  const meanX = xs.reduce((sum, x) => sum + x, 0) / n;
  const meanY = points.reduce((sum, p) => sum + p.value, 0) / n;

  let sxx = 0;
  let sxy = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i]! - meanX;
    sxx += dx * dx;
    sxy += dx * (points[i]!.value - meanY);
  }
  if (sxx === 0) return null;

  const perDay = sxy / sxx;
  return { perDay, intercept: meanY - perDay * meanX };
}

/** Extrapola a inclinação a partir do último ponto observado. `null` se a reta não leva ao alvo no futuro. */
export function projectWhen(trend: Trend, lastPoint: TrendPoint, target: number): Date | null {
  if (trend.perDay === 0) return null;
  const days = (target - lastPoint.value) / trend.perDay;
  if (!Number.isFinite(days) || days <= 0) return null;
  return new Date(lastPoint.at.getTime() + days * MS_PER_DAY);
}

const round1 = (value: number): number => Math.round(value * 10) / 10;

export function buildTypeInsight(input: TypeInsightInput): TypeInsight {
  const { series } = input;
  const last = series[series.length - 1];
  const trend = linearTrend(series);

  const base: TypeInsight = {
    series: series.map((p) => ({ analysisId: p.analysisId, at: p.at.toISOString(), value: p.value, unit: p.unit })),
    latest: last ? { value: last.value, unit: last.unit, at: last.at.toISOString() } : null,
    trend: trend ? { perDay: trend.perDay } : null,
    projection: null,
    indicators: [],
  };
  if (!last) return base;

  switch (input.type) {
    case "eucalyptus_count":
      return { ...base, indicators: eucalyptusIndicators(last.value, input.areaHa, input.settings) };
    case "pool_capacity":
      return {
        ...base,
        indicators: poolIndicators(last.value, series, input.settings),
        projection: poolProjection(trend, last),
        events: refillEvents(series),
      };
    default:
      return base;
  }
}

function eucalyptusIndicators(trees: number, areaHa: number, settings: PlotSettings): Indicator[] {
  if (areaHa <= 0) return [];
  const treesPerHa = trees / areaHa;
  const expected = settings.expectedTreesPerHa ?? DEFAULT_TREES_PER_HA;
  const gapPct = ((expected - treesPerHa) / expected) * 100;
  const perTree = settings.woodVolumePerTreeM3 ?? DEFAULT_WOOD_VOLUME_PER_TREE_M3;
  const woodM3 = trees * perTree;
  return [
    {
      key: "treesPerHa",
      label: "Árvores por hectare",
      value: round1(treesPerHa),
      unit: "árvores/ha",
      status: "info",
      hint: "Densidade de árvores detectadas na última análise dividida pela área do talhão.",
    },
    {
      key: "expectedTreesPerHa",
      label: "Densidade planejada",
      value: expected,
      unit: "árvores/ha",
      status: "info",
      hint: "Densidade esperada no plantio; padrão de 1667 corresponde ao espaçamento 3×2 m.",
    },
    {
      key: "plantingGapPct",
      label: "Falhas de plantio",
      value: round1(gapPct),
      unit: "%",
      status: gapPct < 10 ? "ok" : gapPct < 25 ? "warn" : "bad",
      hint: "Percentual de covas sem árvore em relação ao plantio planejado.",
    },
    {
      key: "woodVolumeM3",
      label: "Produção estimada de madeira",
      value: round1(woodM3),
      unit: "m³",
      status: "info",
      hint: `Árvores detectadas × ${perTree} m³ por árvore. Estimativa para idade de corte (~7 anos); ajuste o volume por árvore nas configurações.`,
    },
    {
      key: "woodVolumePerHa",
      label: "Madeira por hectare",
      value: round1(woodM3 / areaHa),
      unit: "m³/ha",
      status: "info",
      hint: "Produção estimada de madeira dividida pela área do talhão.",
    },
  ];
}

function poolIndicators(volume: number, series: readonly SeriesPoint[], settings: PlotSettings): Indicator[] {
  const capacity = settings.poolCapacityM3 ?? Math.max(...series.map((p) => p.value));
  const indicators: Indicator[] = [];
  if (capacity > 0) {
    const fillPct = (volume / capacity) * 100;
    indicators.push({
      key: "fillPct",
      label: "Nível do reservatório",
      value: round1(fillPct),
      unit: "%",
      status: fillPct >= 50 ? "ok" : fillPct >= 25 ? "warn" : "bad",
      hint: "Volume atual em relação à capacidade total do reservatório.",
    });
  }
  if (settings.irrigationM3PerDay !== undefined) {
    const autonomyDays = volume / settings.irrigationM3PerDay;
    indicators.push({
      key: "autonomyDays",
      label: "Autonomia de irrigação",
      value: round1(autonomyDays),
      unit: "dias",
      status: autonomyDays >= 30 ? "ok" : autonomyDays >= 10 ? "warn" : "bad",
      hint: "Dias de irrigação que o volume atual sustenta no consumo diário configurado.",
    });
  }
  return indicators;
}

function poolProjection(trend: Trend | null, last: TrendPoint): TypeInsight["projection"] {
  const falling = trend !== null && trend.perDay < 0;
  const reachesAt = falling ? projectWhen(trend, last, 0) : null;
  return { targetValue: 0, targetLabel: "Reservatório vazio", reachesAt: reachesAt?.toISOString() ?? null };
}

export function refillEvents(series: readonly SeriesPoint[]): RefillEvent[] {
  const events: RefillEvent[] = [];
  for (let i = 1; i < series.length; i++) {
    const prev = series[i - 1]!;
    const curr = series[i]!;
    if (curr.value <= prev.value) continue;
    events.push({ from: prev.at.toISOString(), to: curr.at.toISOString(), gainedM3: round1(curr.value - prev.value) });
  }
  return events;
}

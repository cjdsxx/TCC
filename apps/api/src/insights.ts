import { z } from "zod";

import type { AnalysisResult } from "./adapters.js";

export const plotSettingsSchema = z.object({
  expectedTreesPerHa: z.number().positive().optional(),
  woodVolumePerTreeM3: z.number().positive().optional(),
  /** Distância entre árvores na linha de plantio, em metros; repassada ao adaptador de contagem. */
  treeSpacingM: z.number().positive().optional(),
  irrigationM3PerDay: z.number().positive().optional(),
  poolCapacityM3: z.number().positive().optional(),
  /** Profundidade máxima (m) e talude (H:V) do reservatório; repassados ao adaptador de volume. */
  poolMaxDepthM: z.number().positive().optional(),
  poolSlopeHV: z.number().positive().optional(),
});
export type PlotSettings = z.infer<typeof plotSettingsSchema>;

/** Espaçamento 3×2 m: 10000 / 6 ≈ 1667 árvores por hectare. */
export const DEFAULT_TREES_PER_HA = 1667;
/**
 * Volume médio de madeira por árvore de eucalipto na idade de corte (~7 anos), em m³.
 * Derivado: produtividade média brasileira de 34,4 m³/ha/ano (IBÁ, 2026,
 * https://iba.org/comunicacao/iba-na-midia/noticias/) × 7 anos de ciclo ≈ 241 m³/ha, dividido por
 * 1667 árvores/ha (espaçamento 3×2 m, o mais adotado segundo a Embrapa Florestas,
 * https://www.embrapa.br/web/florestas/eucalipto/perguntas-e-respostas) ≈ 0,14 m³. Ordem de grandeza; configurável por talhão.
 */
export const DEFAULT_WOOD_VOLUME_PER_TREE_M3 = 0.14;
const MS_PER_DAY = 86_400_000;
/** Mês médio (365,25 / 12); converte dias de autonomia em meses até esvaziar. */
const DAYS_PER_MONTH = 30.44;
const FORECAST_MONTHS = 3;
/**
 * As leituras são mensais e a fazenda fica em Minas Gerais: o mês de uma leitura é o mês civil
 * em America/Sao_Paulo, não em UTC. Uma análise às 23h do dia 31 (02h UTC do dia 1º) fica no mês certo.
 */
const MONTH_KEY_FORMAT = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit" });
const MONTH_ABBR_FORMAT = new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: "UTC" });
const NUMBER_FORMAT = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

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

/** Última leitura de cada mês civil (fuso America/Sao_Paulo), em ordem crescente de mês. */
export interface MonthlyPoint {
  readonly month: string; // YYYY-MM
  readonly at: string;
  readonly value: number;
  readonly analysisId: string;
}

export interface MonthComparison {
  readonly current: { month: string; value: number };
  readonly previous: { month: string; value: number } | null;
  readonly delta: number | null;
  readonly deltaPct: number | null;
}

export interface ForecastPoint {
  readonly month: string;
  readonly value: number;
}

export interface TypeInsight {
  readonly series: readonly { analysisId: string; at: string; value: number; unit: string }[];
  readonly latest: { value: number; unit: string; at: string } | null;
  readonly trend: { perDay: number } | null;
  readonly projection: { targetValue: number; targetLabel: string; reachesAt: string | null } | null;
  readonly monthly: readonly MonthlyPoint[];
  readonly comparison: MonthComparison | null;
  readonly forecast: readonly ForecastPoint[];
  readonly indicators: readonly Indicator[];
  readonly events?: readonly RefillEvent[];
  /** Referência mais recente, quando nenhuma medida veio depois dela; fica fora da série. */
  readonly latestReference: { analysisId: string; at: string; value: number; unit: string } | null;
  /** Leituras que a sanidade mensal barrou: ficam no histórico, fora da série e dos indicadores. */
  readonly suspect: readonly SuspectReading[];
}

export interface SuspectReading {
  readonly analysisId: string;
  readonly at: string;
  readonly value: number;
  readonly unit: string;
  readonly reason: string;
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
  readonly latestReference?: SeriesPoint | null;
}

export interface DoneAnalysis {
  readonly id: string;
  readonly type: string;
  readonly result: AnalysisResult | null;
  /** Momento da leitura: a data da imagem, quando o usuário a informou, senão o pedido. */
  readonly created_at: Date;
}

export interface TypeSeries {
  readonly series: readonly SeriesPoint[];
  readonly latestReference: SeriesPoint | null;
}

/**
 * Separa por tipo as análises concluídas, que chegam em ordem cronológica. A referência (número que o
 * adaptador põe no lugar da medida) não entra na série: não é leitura. A mais recente segue à parte,
 * e só enquanto nenhuma medida vier depois dela, para a tela avisar o usuário.
 */
export function seriesByType(rows: readonly DoneAnalysis[]): ReadonlyMap<string, TypeSeries> {
  const byType = new Map<string, { series: SeriesPoint[]; latestReference: SeriesPoint | null }>();
  for (const row of rows) {
    if (!row.result) continue;
    const { value, unit, basis } = row.result.summary;
    const point: SeriesPoint = { analysisId: row.id, at: row.created_at, value, unit };
    const entry = byType.get(row.type) ?? { series: [], latestReference: null };
    if (basis === "reference") {
      entry.latestReference = point;
    } else {
      entry.series.push(point);
      entry.latestReference = null;
    }
    byType.set(row.type, entry);
  }
  return byType;
}

export interface PlotAlert {
  readonly level: "warn" | "bad";
  readonly type: string;
  readonly message: string;
}

/** Mínimos quadrados sobre pares (x, y). `null` com menos de 2 pontos ou todos no mesmo x. */
function fitLine(xs: readonly number[], ys: readonly number[]): { slope: number; intercept: number } | null {
  const n = xs.length;
  if (n < 2) return null;
  const meanX = xs.reduce((sum, x) => sum + x, 0) / n;
  const meanY = ys.reduce((sum, y) => sum + y, 0) / n;

  let sxx = 0;
  let sxy = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i]! - meanX;
    sxx += dx * dx;
    sxy += dx * (ys[i]! - meanY);
  }
  if (sxx === 0) return null;

  const slope = sxy / sxx;
  return { slope, intercept: meanY - slope * meanX };
}

/** Regressão linear simples; x em dias desde o primeiro ponto, intercept é o valor da reta em x = 0. */
export function linearTrend(points: readonly TrendPoint[]): Trend | null {
  const first = points[0];
  if (!first) return null;
  const line = fitLine(
    points.map((p) => (p.at.getTime() - first.at.getTime()) / MS_PER_DAY),
    points.map((p) => p.value),
  );
  return line ? { perDay: line.slope, intercept: line.intercept } : null;
}

/** Extrapola a inclinação a partir do último ponto observado. `null` se a reta não leva ao alvo no futuro. */
export function projectWhen(trend: Trend, lastPoint: TrendPoint, target: number): Date | null {
  if (trend.perDay === 0) return null;
  const days = (target - lastPoint.value) / trend.perDay;
  if (!Number.isFinite(days) || days <= 0) return null;
  return new Date(lastPoint.at.getTime() + days * MS_PER_DAY);
}

const round1 = (value: number): number => Math.round(value * 10) / 10;

export const monthKey = (at: Date): string => MONTH_KEY_FORMAT.format(at);

const DAY_KEY_FORMAT = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" });

/**
 * Data da imagem enviada (YYYY-MM-DD) como instante ao meio-dia de Brasília, longe da virada do dia;
 * `null` se estiver depois de hoje. É ela que põe a leitura no mês certo quando o envio atrasa.
 */
export function imageTakenAt(day: string, now: Date): Date | null {
  if (day > DAY_KEY_FORMAT.format(now)) return null;
  return new Date(`${day}T12:00:00-03:00`);
}

/** Posição de uma chave YYYY-MM numa contagem contínua de meses. */
function monthIndex(month: string): number {
  const [year, mon] = month.split("-").map(Number) as [number, number];
  return year * 12 + (mon - 1);
}

/** Soma `n` meses a uma chave YYYY-MM. */
export function addMonths(month: string, n: number): string {
  const total = monthIndex(month) + n;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
}

/** "2026-09" → "set." */
export const monthAbbr = (month: string): string => MONTH_ABBR_FORMAT.format(new Date(`${month}-15T12:00:00Z`));

/** Última leitura de cada mês; a série já vem em ordem cronológica, então a última inserida vence. */
export function monthlySeries(series: readonly SeriesPoint[]): MonthlyPoint[] {
  const byMonth = new Map<string, MonthlyPoint>();
  for (const p of series) {
    const month = monthKey(p.at);
    byMonth.set(month, { month, at: p.at.toISOString(), value: p.value, analysisId: p.analysisId });
  }
  return [...byMonth.values()].sort((a, b) => a.month.localeCompare(b.month));
}

const pick = (p: MonthlyPoint): { month: string; value: number } => ({ month: p.month, value: p.value });

/**
 * Mês mais recente contra o mês lido imediatamente antes dele. Se um mês foi pulado, compara com o
 * último lido; `previous.month` diz qual foi.
 */
export function compareMonths(monthly: readonly MonthlyPoint[]): MonthComparison | null {
  const current = monthly[monthly.length - 1];
  if (!current) return null;
  const previous = monthly[monthly.length - 2];
  if (!previous) return { current: pick(current), previous: null, delta: null, deltaPct: null };
  const delta = current.value - previous.value;
  return {
    current: pick(current),
    previous: pick(previous),
    delta,
    deltaPct: previous.value === 0 ? null : round1((delta / previous.value) * 100),
  };
}

/**
 * Regressão linear com x = meses de calendário desde a primeira leitura: um mês sem leitura fica como
 * lacuna na reta, e não como se as duas leituras vizinhas fossem consecutivas. Próximos 3 meses após
 * o último, nunca negativo.
 */
export function forecastMonths(monthly: readonly MonthlyPoint[]): ForecastPoint[] {
  const first = monthly[0];
  const last = monthly[monthly.length - 1];
  if (!first || !last) return [];
  const origin = monthIndex(first.month);
  const line = fitLine(
    monthly.map((p) => monthIndex(p.month) - origin),
    monthly.map((p) => p.value),
  );
  if (!line) return [];
  const lastX = monthIndex(last.month) - origin;
  return Array.from({ length: FORECAST_MONTHS }, (_, k) => ({
    month: addMonths(last.month, k + 1),
    value: Math.max(0, round1(line.intercept + line.slope * (lastX + k + 1))),
  }));
}

// ---- Sanidade mensal: o número do algoritmo precisa ser plausível antes de virar leitura ----

/**
 * Tolerâncias: escolhas de projeto, folgadas em relação ao erro de contagem medido (2,1% na imagem
 * sintética) para não barrar leitura boa. Queda nunca é suspeita: é o fato que os alertas precisam ver.
 */
const MAX_VOLUME_OVER_CAPACITY = 1.1;
const MAX_TREES_OVER_PLAN = 1.2;
const MAX_TREE_RISE = 0.05;

const pct = (ratio: number): string => `${fmt(round1(ratio * 100))}%`;

/** Motivo de a leitura ser implausível, ou `null`. `previous` é a leitura anterior, aceita ou não. */
function implausibility(input: TypeInsightInput, point: SeriesPoint, previous: SeriesPoint | undefined): string | null {
  if (point.value < 0) return "valor negativo";
  if (input.type === "pool_capacity") {
    const capacity = input.settings.poolCapacityM3;
    if (capacity !== undefined && point.value > capacity * MAX_VOLUME_OVER_CAPACITY) {
      return `volume ${pct(point.value / capacity)} da capacidade configurada`;
    }
  }
  if (input.type === "eucalyptus_count") {
    const planned = input.areaHa * (input.settings.expectedTreesPerHa ?? DEFAULT_TREES_PER_HA);
    if (planned > 0 && point.value > planned * MAX_TREES_OVER_PLAN) {
      return `${pct(point.value / planned)} do plantio planejado`;
    }
    // Comparar com a leitura anterior, aceita ou não, faz a seguinte no mesmo nível confirmar um replantio
    if (previous && previous.value > 0 && point.value > previous.value * (1 + MAX_TREE_RISE)) {
      return `subiu ${pct(point.value / previous.value - 1)} desde a leitura anterior; árvores não surgem de um mês para o outro`;
    }
  }
  return null;
}

/**
 * Queda de contagem seguida de duas leituras de volta ao nível anterior: foi subcontagem (nuvem,
 * sombra), não perda. A queda sai e a primeira volta, barrada como subida, entra. Com uma leitura
 * só de volta não se distingue subcontagem de perda verdadeira seguida de contagem alta, e perda
 * verdadeira nunca pode sumir: por isso a confirmação pede duas.
 */
function clearUndercounts(input: TypeInsightInput, reasons: (string | null)[]): void {
  if (input.type !== "eucalyptus_count") return;
  const { series } = input;
  for (let i = 3; i < series.length; i++) {
    const [before, dip, back1, back2] = [series[i - 3]!, series[i - 2]!, series[i - 1]!, series[i]!];
    const nearBefore = (p: SeriesPoint): boolean => Math.abs(p.value / before.value - 1) <= MAX_TREE_RISE;
    const pattern = reasons[i - 3] === null && reasons[i - 2] === null && reasons[i - 1] !== null && reasons[i] === null;
    if (pattern && dip.value < before.value && nearBefore(back1) && nearBefore(back2)) {
      reasons[i - 2] = `caiu ${pct(1 - dip.value / before.value)} e as duas leituras seguintes voltaram ao nível anterior; provável subcontagem`;
      reasons[i - 1] = null;
    }
  }
}

/** Separa as leituras plausíveis das suspeitas, sem reordenar. */
export function screenReadings(input: TypeInsightInput): { readonly accepted: SeriesPoint[]; readonly suspect: SuspectReading[] } {
  const { series } = input;
  const reasons = series.map((point, i) => implausibility(input, point, series[i - 1]));
  clearUndercounts(input, reasons);
  const accepted: SeriesPoint[] = [];
  const suspect: SuspectReading[] = [];
  series.forEach((point, i) => {
    const reason = reasons[i];
    if (reason === null || reason === undefined) accepted.push(point);
    else suspect.push({ analysisId: point.analysisId, at: point.at.toISOString(), value: point.value, unit: point.unit, reason });
  });
  return { accepted, suspect };
}

export function buildTypeInsight(input: TypeInsightInput): TypeInsight {
  const { accepted: series, suspect } = screenReadings(input);
  const last = series[series.length - 1];
  const trend = linearTrend(series);
  const monthly = monthlySeries(series);
  const comparison = compareMonths(monthly);

  const base: TypeInsight = {
    series: series.map((p) => ({ analysisId: p.analysisId, at: p.at.toISOString(), value: p.value, unit: p.unit })),
    latest: last ? { value: last.value, unit: last.unit, at: last.at.toISOString() } : null,
    trend: trend ? { perDay: trend.perDay } : null,
    projection: null,
    monthly,
    comparison,
    forecast: forecastMonths(monthly),
    indicators: [],
    latestReference: input.latestReference ? { ...input.latestReference, at: input.latestReference.at.toISOString() } : null,
    suspect,
  };
  if (!last) return base;

  switch (input.type) {
    case "eucalyptus_count":
      return { ...base, indicators: eucalyptusIndicators(last.value, input.areaHa, input.settings, comparison) };
    case "pool_capacity":
      return {
        ...base,
        indicators: poolIndicators(last.value, series, input.settings, trend, comparison),
        projection: poolProjection(trend, last, input.settings),
        events: refillEvents(series),
      };
    default:
      return base;
  }
}

function eucalyptusIndicators(trees: number, areaHa: number, settings: PlotSettings, comparison: MonthComparison | null): Indicator[] {
  if (areaHa <= 0) return [];
  const treesPerHa = trees / areaHa;
  const expected = settings.expectedTreesPerHa ?? DEFAULT_TREES_PER_HA;
  const gapPct = ((expected - treesPerHa) / expected) * 100;
  const perTree = settings.woodVolumePerTreeM3 ?? DEFAULT_WOOD_VOLUME_PER_TREE_M3;
  const woodM3 = trees * perTree;
  const indicators: Indicator[] = [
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
  const changePct = comparison?.deltaPct;
  if (changePct !== null && changePct !== undefined) {
    indicators.push({
      key: "treeChangePct",
      label: "Variação de árvores",
      value: changePct,
      unit: "%",
      status: changePct >= -2 ? "ok" : changePct >= -5 ? "warn" : "bad",
      hint: "Variação de árvores detectadas em relação ao mês anterior; queda pode indicar mortalidade, corte ou falha de detecção.",
    });
  }
  return indicators;
}

/** Autonomia em dias e meses até esvaziar medem o mesmo prazo: uma régua só, a dos meses. */
function emptyingStatus(days: number): IndicatorStatus {
  const months = days / DAYS_PER_MONTH;
  return months >= 3 ? "ok" : months >= 1 ? "warn" : "bad";
}

/** Dias até esvaziar: pelo consumo configurado quando existe, senão pela tendência (só se estiver caindo). */
function daysToEmpty(volume: number, settings: PlotSettings, trend: Trend | null): number | null {
  if (settings.irrigationM3PerDay !== undefined) return volume / settings.irrigationM3PerDay;
  if (trend && trend.perDay < 0) return volume / -trend.perDay;
  return null;
}

function poolIndicators(
  volume: number,
  series: readonly SeriesPoint[],
  settings: PlotSettings,
  trend: Trend | null,
  comparison: MonthComparison | null,
): Indicator[] {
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
  const changePct = comparison?.deltaPct;
  if (changePct !== null && changePct !== undefined) {
    indicators.push({
      key: "levelChangePct",
      label: "Variação do volume",
      value: changePct,
      unit: "%",
      status: "info",
      hint: "Variação do volume em relação ao mês anterior; alta indica recarga, queda indica consumo maior que a entrada.",
    });
  }
  const irrigation = settings.irrigationM3PerDay;
  if (irrigation !== undefined) {
    const autonomyDays = volume / irrigation;
    indicators.push({
      key: "autonomyDays",
      label: "Autonomia de irrigação",
      value: round1(autonomyDays),
      unit: "dias",
      status: emptyingStatus(autonomyDays),
      hint: "Dias de irrigação que o volume atual sustenta no consumo diário configurado.",
    });
  }
  const days = daysToEmpty(volume, settings, trend);
  if (days !== null) {
    const months = days / DAYS_PER_MONTH;
    indicators.push({
      key: "monthsToEmpty",
      label: "Meses até esvaziar",
      value: round1(months),
      unit: "meses",
      status: emptyingStatus(days),
      hint:
        irrigation !== undefined
          ? "Meses que o volume atual sustenta no consumo diário configurado; mesma base da autonomia em dias."
          : "Meses até o volume chegar a zero mantendo a queda observada nas leituras; configure o consumo diário para estimar pelo uso real.",
    });
  }
  return indicators;
}

function poolProjection(trend: Trend | null, last: TrendPoint, settings: PlotSettings): TypeInsight["projection"] {
  const days = daysToEmpty(last.value, settings, trend);
  const reachesAt = days !== null && days > 0 ? new Date(last.at.getTime() + days * MS_PER_DAY) : null;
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

// ---- Alertas: "<nome>: <fato>. <ação>." ----

type AlertLevel = PlotAlert["level"];

/** Uma ação por (indicador, status). Indicador sem entrada aqui não vira alerta. */
const ALERT_ACTIONS: Readonly<Record<string, Readonly<Record<AlertLevel, string>>>> = {
  plantingGapPct: { warn: "Avaliar replantio nas falhas", bad: "Planejar replantio do talhão" },
  treeChangePct: { warn: "Verificar em campo", bad: "Verificar em campo com urgência" },
  fillPct: { warn: "Acompanhar o nível e priorizar a irrigação", bad: "Reduzir irrigação ou planejar captação" },
  autonomyDays: { warn: "Revisar o consumo diário", bad: "Reduzir irrigação imediatamente" },
  monthsToEmpty: { warn: "Planejar captação antes do fim do período", bad: "Reduzir irrigação ou planejar captação" },
};

const fmt = (value: number): string => NUMBER_FORMAT.format(value);

/** O fato em linguagem de produtor; `since` é o mês anterior abreviado ("set.") quando há comparação. */
function alertFact(ind: Indicator, since: string | null, byConsumption: boolean): string {
  switch (ind.key) {
    case "plantingGapPct":
      return `${fmt(ind.value)}% de falhas de plantio`;
    case "treeChangePct":
      return `perdeu ${fmt(Math.abs(ind.value))}% das árvores${since ? ` desde ${since}` : ""}`;
    case "fillPct":
      return `${fmt(ind.value)}% da capacidade`;
    case "autonomyDays":
      return `autonomia de ${fmt(ind.value)} dias no consumo atual`;
    case "monthsToEmpty":
      return `esvazia em ${fmt(ind.value)} ${ind.value <= 1 ? "mês" : "meses"} ${byConsumption ? "no consumo atual" : "na tendência atual"}`;
    default:
      return `${ind.label.toLowerCase()} em ${fmt(ind.value)} ${ind.unit}`;
  }
}

export interface BuildAlertsInput {
  readonly name: string;
  readonly type: string;
  readonly insight: TypeInsight;
  readonly settings: PlotSettings;
}

export function buildAlerts({ name, type, insight, settings }: BuildAlertsInput): PlotAlert[] {
  const since = insight.comparison?.previous ? monthAbbr(insight.comparison.previous.month) : null;
  const byConsumption = settings.irrigationM3PerDay !== undefined;
  const alerts: PlotAlert[] = [];
  // Autonomia em dias e esvaziamento em meses são o mesmo fato em unidades diferentes: um alerta basta
  const hasMonthsToEmpty = insight.indicators.some((ind) => ind.key === "monthsToEmpty");
  for (const ind of insight.indicators) {
    if (ind.status !== "warn" && ind.status !== "bad") continue;
    if (ind.key === "autonomyDays" && hasMonthsToEmpty) continue;
    const action = ALERT_ACTIONS[ind.key]?.[ind.status];
    if (!action) continue;
    const fact = alertFact(ind, since, byConsumption);
    // "desde set." já termina em ponto
    alerts.push({ level: ind.status, type, message: `${name}: ${fact}${fact.endsWith(".") ? "" : "."} ${action}.` });
  }
  return alerts;
}

const LEVEL_RANK: Readonly<Record<AlertLevel, number>> = { bad: 0, warn: 1 };

/** Mais grave primeiro; `Array.prototype.sort` é estável, então a ordem original vale dentro do mesmo nível. */
export const compareAlerts = (a: PlotAlert, b: PlotAlert): number => LEVEL_RANK[a.level] - LEVEL_RANK[b.level];

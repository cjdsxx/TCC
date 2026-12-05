import { z } from "zod";

import type { AnalysisResult } from "./adapters.js";

export const plotSettingsSchema = z.object({
  expectedTreesPerHa: z.number().positive().optional(),
  woodVolumePerTreeM3: z.number().positive().optional(),
  /** Distância entre árvores na linha de plantio, em metros; repassada ao adaptador de contagem. */
  treeSpacingM: z.number().positive().optional(),
  /**
   * Queda mensal da contagem, em %, a partir da qual o talhão entra em atenção e em crítico; a crítica
   * também é a queda que espera confirmação. Padrão 2 e 5: servem a imagens de mesma resolução e bem
   * registradas; para outra fonte, tirar do erro do algoritmo nela (E6 do artigo).
   */
  dropWarnPct: z.number().positive().max(50).optional(),
  dropBadPct: z.number().positive().max(50).optional(),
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
 * Volume médio de madeira com casca por árvore plantada de eucalipto na idade de corte, em m³. Derivado:
 * produtividade média brasileira de 34,5 m³/ha/ano na idade média de 7 anos (Ibá, Relatório Anual 2026,
 * p. 42, https://iba.org/wp-content/uploads/2026/10/IBA_relatorio_2026_digital.pdf) ≈ 242 m³/ha, dividido
 * por 1667 árvores/ha (espaçamento 3×2 m, um dos mais adotados segundo a Embrapa Florestas,
 * https://www.embrapa.br/en/web/florestas/eucalipto/perguntas-e-respostas) ≈ 0,14 m³. Não é modelo
 * volumétrico: é ordem de grandeza, configurável por talhão.
 */
export const DEFAULT_WOOD_VOLUME_PER_TREE_M3 = 0.14;
/** Limiares padrão de queda mensal da contagem, em %: atenção e crítico (o crítico espera confirmação). */
export const DEFAULT_DROP_WARN_PCT = 2;
export const DEFAULT_DROP_BAD_PCT = 5;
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

export interface SeriesPoint {
  readonly at: Date;
  readonly value: number;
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
  /** Ritmo atual, o mesmo da projeção e da data de esvaziamento. */
  readonly trend: { perDay: number } | null;
  readonly projection: { targetValue: number; targetLabel: string; reachesAt: string | null } | null;
  readonly monthly: readonly MonthlyPoint[];
  readonly comparison: MonthComparison | null;
  readonly forecast: readonly ForecastPoint[];
  readonly indicators: readonly Indicator[];
  readonly events?: readonly RefillEvent[];
  /** Referência mais recente, quando nenhuma medida veio depois dela; fica fora da série. */
  readonly latestReference: { analysisId: string; at: string; value: number; unit: string } | null;
  /** Leituras que a verificação de plausibilidade barrou: ficam no histórico, fora da série e dos indicadores. */
  readonly suspect: readonly SuspectReading[];
  /** Última leitura, quando ela caiu mais que o limite e espera a próxima para entrar na série. */
  readonly pending: SuspectReading | null;
  /** Queda que a última leitura confirmou. */
  readonly confirmedDrop: ConfirmedDrop | null;
}

export interface SuspectReading {
  readonly analysisId: string;
  readonly at: string;
  readonly value: number;
  readonly unit: string;
  readonly reason: string;
}

export interface ConfirmedDrop {
  /** Mês da última leitura antes da queda. */
  readonly fromMonth: string;
  /** Mês da leitura que caiu. */
  readonly dropMonth: string;
  /** Variação da queda, negativa, com 1 decimal. */
  readonly pct: number;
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

/** Inclinação de mínimos quadrados sobre pares (x, y). `null` com menos de 2 pontos ou todos no mesmo x. */
function fitSlope(xs: readonly number[], ys: readonly number[]): number | null {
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
  return sxx === 0 ? null : sxy / sxx;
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

// ---- Projeção: o ritmo recente; o consumo configurado só enquanto faltam leituras ----

/** Quantos meses lidos entram na inclinação recente. */
const RECENT_MONTHS = 3;

/**
 * Inclinação, por mês de calendário, das três últimas leituras mensais; `null` com menos de duas. Um mês
 * sem leitura fica como lacuna, e não como se as duas leituras vizinhas fossem consecutivas.
 */
function recentSlope(monthly: readonly MonthlyPoint[]): number | null {
  const recent = monthly.slice(-RECENT_MONTHS);
  return fitSlope(
    recent.map((p) => monthIndex(p.month)),
    recent.map((p) => p.value),
  );
}

interface MonthlyRate {
  readonly perMonth: number;
  /** O ritmo veio do consumo configurado, e não das leituras. */
  readonly byConsumption: boolean;
}

/**
 * Ritmo da área por mês: a inclinação dos três últimos meses lidos. O reservatório com menos de duas
 * leituras mensais usa o consumo configurado. No experimento do sétimo ciclo, o ritmo das leituras errou
 * menos que o consumo certo a data nas previsões de esvaziamento cumpridas (mediana de 33 contra 84 dias)
 * e a projeção, porque o consumo não vê a evaporação nem a chuva e sofre mais com o viés do volume lido.
 * Contando as previsões que não se cumpriram, os dois erram por meses (docs/artigo/apoio/
 * reanalise-pos-parecer-2026-12-05.txt). A projeção da contagem de árvores nunca sobe: a subida
 * verdadeira, de replantio ou brotação, entra pela regra de replantio da verificação.
 */
function monthlyRate(type: string, settings: PlotSettings, monthly: readonly MonthlyPoint[]): MonthlyRate | null {
  const slope = recentSlope(monthly);
  if (slope !== null) return { perMonth: type === "eucalyptus_count" ? Math.min(0, slope) : slope, byConsumption: false };
  const consumption = type === "pool_capacity" ? settings.irrigationM3PerDay : undefined;
  return consumption === undefined ? null : { perMonth: -consumption * DAYS_PER_MONTH, byConsumption: true };
}

/**
 * Os 3 meses seguintes ao último lido, a partir da última leitura, no ritmo de `monthlyRate`. Nunca
 * negativo, e o volume nunca passa da capacidade configurada.
 */
export function forecastMonths(monthly: readonly MonthlyPoint[], type: string, settings: PlotSettings): ForecastPoint[] {
  const last = monthly[monthly.length - 1];
  const rate = monthlyRate(type, settings, monthly);
  if (!last || rate === null) return [];
  const ceiling = type === "pool_capacity" ? (settings.poolCapacityM3 ?? Infinity) : Infinity;
  return Array.from({ length: FORECAST_MONTHS }, (_, k) => ({
    month: addMonths(last.month, k + 1),
    value: Math.min(ceiling, Math.max(0, round1(last.value + rate.perMonth * (k + 1)))),
  }));
}

// ---- Verificação de plausibilidade: o número do algoritmo precisa ser plausível antes de virar leitura ----

/**
 * Tolerâncias: escolhas de projeto, folgadas em relação ao erro de contagem medido (2,1% na imagem
 * sintética) para não barrar leitura boa.
 */
const MAX_VOLUME_OVER_CAPACITY = 1.1;
const MAX_TREES_OVER_PLAN = 1.2;
const MAX_TREE_RISE = 0.05;
/** Limiares de queda mensal do talhão, em %. A queda maior que o crítico espera a leitura seguinte para entrar na série. */
const dropThresholds = (settings: PlotSettings): { readonly warn: number; readonly bad: number } => ({
  warn: settings.dropWarnPct ?? DEFAULT_DROP_WARN_PCT,
  bad: settings.dropBadPct ?? DEFAULT_DROP_BAD_PCT,
});
/**
 * A primeira leitura de um talhão, que não tem anterior com que se comparar, compara-se com o plantio
 * planejado: com falhas acima do limiar crítico (25%), ela espera a segunda, como a queda. Uma nuvem na
 * primeira imagem não gera alerta crítico; um talhão de fato ruim gera, um mês depois.
 */
const MAX_UNCONFIRMED_FIRST_GAP = 0.25;

const pct = (ratio: number): string => `${fmt(round1(ratio * 100))}%`;

const plannedTrees = (input: TypeInsightInput): number => input.areaHa * (input.settings.expectedTreesPerHa ?? DEFAULT_TREES_PER_HA);

/** Motivo de a leitura, sozinha, ser implausível, ou `null`. */
function absoluteImplausibility(input: TypeInsightInput, point: SeriesPoint): string | null {
  if (point.value < 0) return "valor negativo";
  if (input.type === "pool_capacity") {
    const capacity = input.settings.poolCapacityM3;
    if (capacity !== undefined && point.value > capacity * MAX_VOLUME_OVER_CAPACITY) {
      return `volume ${pct(point.value / capacity)} da capacidade configurada`;
    }
  }
  if (input.type === "eucalyptus_count") {
    const planned = plannedTrees(input);
    if (planned > 0 && point.value > planned * MAX_TREES_OVER_PLAN) {
      return `${pct(point.value / planned)} do plantio planejado`;
    }
  }
  return null;
}

export interface ScreenedReadings {
  readonly accepted: SeriesPoint[];
  readonly suspect: SuspectReading[];
  readonly pending: SuspectReading | null;
  readonly confirmedDrop: ConfirmedDrop | null;
}

const toSuspect = (point: SeriesPoint, reason: string): SuspectReading => ({
  analysisId: point.analysisId,
  at: point.at.toISOString(),
  value: point.value,
  unit: point.unit,
  reason,
});

/**
 * Separa as leituras plausíveis das suspeitas, em ordem cronológica. Na contagem de árvores, uma queda
 * maior que o limiar crítico (5% por padrão, `dropBadPct`) fica "a confirmar" e a leitura seguinte
 * decide: se ela ficar mais perto do nível de antes
 * da queda, a queda foi subcontagem (nuvem, sombra) e sai da série; se ficar mais perto do nível da
 * queda, ou no meio, a queda se confirma, porque perda verdadeira nunca pode sumir. A subida de mais
 * de 5% sobre a última leitura aceita é suspeita; uma segunda leitura no mesmo nível confirma o replantio.
 * A primeira leitura de um talhão com falhas acima de 25% espera a segunda do mesmo modo, com o plantio
 * planejado no lugar do nível anterior.
 */
export function screenReadings(input: TypeInsightInput): ScreenedReadings {
  const accepted: SeriesPoint[] = [];
  const suspect: SuspectReading[] = [];
  let pending: { point: SeriesPoint; before: SeriesPoint; first: boolean } | null = null;
  let confirmedDrop: ConfirmedDrop | null = null;
  let lastRise: SeriesPoint | null = null;
  const planned = input.type === "eucalyptus_count" ? plannedTrees(input) : 0;
  const maxUnconfirmedDrop = dropThresholds(input.settings).bad / 100;

  for (const point of input.series) {
    confirmedDrop = null; // vale só quando a confirmação vem da última leitura
    const absolute = absoluteImplausibility(input, point);
    if (absolute) {
      suspect.push(toSuspect(point, absolute));
      continue;
    }
    if (input.type !== "eucalyptus_count") {
      accepted.push(point);
      continue;
    }
    if (pending) {
      const { point: dip, before, first } = pending;
      if (Math.abs(point.value - before.value) < Math.abs(point.value - dip.value)) {
        suspect.push(
          toSuspect(
            dip,
            first
              ? `ficou ${pct(1 - dip.value / before.value)} abaixo do plantio planejado e a leitura seguinte ficou mais perto dele; provável subcontagem`
              : `caiu ${pct(1 - dip.value / before.value)} e a leitura seguinte voltou ao nível anterior; provável subcontagem`,
          ),
        );
      } else {
        accepted.push(dip);
        // a primeira leitura confirmada não é queda: as falhas acima de 25% já alertam pelo indicador
        if (!first) confirmedDrop = { fromMonth: monthKey(before.at), dropMonth: monthKey(dip.at), pct: round1((dip.value / before.value - 1) * 100) };
      }
      pending = null;
    }
    const base = accepted[accepted.length - 1];
    if (!base && planned > 0 && point.value < planned * (1 - MAX_UNCONFIRMED_FIRST_GAP)) {
      pending = { point, before: { ...point, value: planned }, first: true };
      lastRise = null;
      continue;
    }
    if (base && base.value > 0 && point.value < base.value * (1 - maxUnconfirmedDrop)) {
      pending = { point, before: base, first: false };
      lastRise = null;
      continue;
    }
    if (base && base.value > 0 && point.value > base.value * (1 + MAX_TREE_RISE)) {
      const sameLevelAsRise = lastRise !== null && Math.abs(point.value / lastRise.value - 1) <= MAX_TREE_RISE;
      if (!sameLevelAsRise) {
        suspect.push(toSuspect(point, `subiu ${pct(point.value / base.value - 1)} desde a leitura anterior; árvores não surgem de um mês para o outro`));
        lastRise = point;
        continue;
      }
    }
    lastRise = null;
    accepted.push(point);
  }

  suspect.sort((a, b) => a.at.localeCompare(b.at));
  const waiting = pending
    ? toSuspect(
        pending.point,
        pending.first
          ? `ficou ${pct(1 - pending.point.value / pending.before.value)} abaixo do plantio planejado e espera a próxima imagem para se confirmar`
          : `caiu ${pct(1 - pending.point.value / pending.before.value)} desde a leitura anterior e espera a próxima imagem para se confirmar`,
      )
    : null;
  return { accepted, suspect, pending: waiting, confirmedDrop };
}

export function buildTypeInsight(input: TypeInsightInput): TypeInsight {
  const { accepted: series, suspect, pending, confirmedDrop } = screenReadings(input);
  const last = series[series.length - 1];
  const monthly = monthlySeries(series);
  const comparison = compareMonths(monthly);
  const rate = monthlyRate(input.type, input.settings, monthly);

  const base: TypeInsight = {
    series: series.map((p) => ({ analysisId: p.analysisId, at: p.at.toISOString(), value: p.value, unit: p.unit })),
    latest: last ? { value: last.value, unit: last.unit, at: last.at.toISOString() } : null,
    trend: rate === null ? null : { perDay: rate.perMonth / DAYS_PER_MONTH },
    projection: null,
    monthly,
    comparison,
    forecast: forecastMonths(monthly, input.type, input.settings),
    indicators: [],
    latestReference: input.latestReference ? { ...input.latestReference, at: input.latestReference.at.toISOString() } : null,
    suspect,
    pending,
    confirmedDrop,
  };
  if (!last) return base;

  switch (input.type) {
    case "eucalyptus_count":
      return { ...base, indicators: eucalyptusIndicators(last.value, input.areaHa, input.settings, comparison) };
    case "pool_capacity": {
      const days = daysToEmpty(last.value, rate?.perMonth ?? null);
      return {
        ...base,
        indicators: poolIndicators({ volume: last.value, monthly, settings: input.settings, days, byConsumption: rate?.byConsumption ?? false, comparison }),
        projection: { targetValue: 0, targetLabel: "Reservatório vazio", reachesAt: days === null ? null : new Date(last.at.getTime() + days * MS_PER_DAY).toISOString() },
        events: refillEvents(series, input.settings.irrigationM3PerDay),
      };
    }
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
    const t = dropThresholds(settings);
    indicators.push({
      key: "treeChangePct",
      label: "Variação de árvores",
      value: changePct,
      unit: "%",
      status: changePct >= -t.warn ? "ok" : changePct >= -t.bad ? "warn" : "bad",
      hint: `Variação de árvores detectadas em relação ao mês anterior; queda pode indicar mortalidade, corte ou falha de detecção. Atenção com queda acima de ${fmt(t.warn)}% e crítico acima de ${fmt(t.bad)}%, limiares que se ajustam nas configurações do talhão.`,
    });
  }
  return indicators;
}

/** Situação dos meses até esvaziar: menos de 1 mês é crítico, de 1 a 3 é atenção. */
function emptyingStatus(days: number): IndicatorStatus {
  const months = days / DAYS_PER_MONTH;
  return months >= 3 ? "ok" : months >= 1 ? "warn" : "bad";
}

/** Dias até esvaziar no ritmo mensal de `monthlyRate`; só quando o volume cai. */
function daysToEmpty(volume: number, monthlyRateM3: number | null): number | null {
  if (monthlyRateM3 === null || monthlyRateM3 >= 0) return null;
  return volume / (-monthlyRateM3 / DAYS_PER_MONTH);
}

interface PoolIndicatorsInput {
  readonly volume: number;
  readonly monthly: readonly MonthlyPoint[];
  readonly settings: PlotSettings;
  readonly days: number | null;
  /** Os meses até esvaziar vieram do consumo configurado, por falta de leituras. */
  readonly byConsumption: boolean;
  readonly comparison: MonthComparison | null;
}

function poolIndicators({ volume, monthly, settings, days, byConsumption, comparison }: PoolIndicatorsInput): Indicator[] {
  const capacity = settings.poolCapacityM3 ?? Math.max(...monthly.map((p) => p.value));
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
      // Só informa: o risco de esvaziar fica com os meses até esvaziar, para a tela não dar duas situações
      status: "info",
      hint: "Dias de irrigação que o volume atual sustenta no consumo diário configurado, sem contar chuva nem evaporação. Não é a previsão de esvaziamento: essa está em Meses até esvaziar, que segue as leituras.",
    });
  }
  if (days !== null) {
    const months = days / DAYS_PER_MONTH;
    indicators.push({
      key: "monthsToEmpty",
      label: "Meses até esvaziar",
      value: round1(months),
      unit: "meses",
      status: emptyingStatus(days),
      hint: byConsumption
        ? "Meses que o volume atual sustenta no consumo diário configurado; com duas leituras mensais, passa a seguir o ritmo dos três últimos meses. É uma estimativa grosseira: vale a faixa (menos de 1 mês, de 1 a 3, mais de 3), não o número."
        : "Meses até o volume chegar a zero no ritmo dos três últimos meses lidos, que já inclui consumo, evaporação e chuva, mas não a chuva que ainda vai cair. É uma estimativa grosseira: vale a faixa (menos de 1 mês, de 1 a 3, mais de 3), não o número.",
    });
  }
  return indicators;
}

/**
 * Recarga: intervalo entre duas leituras consecutivas em que o volume subiu. Com o consumo diário
 * configurado, o ganho soma o que se consumiu no intervalo, para a razão com a chuva usar a entrada
 * de água, e não só o saldo.
 */
export function refillEvents(series: readonly SeriesPoint[], consumptionM3PerDay = 0): RefillEvent[] {
  const events: RefillEvent[] = [];
  for (let i = 1; i < series.length; i++) {
    const prev = series[i - 1]!;
    const curr = series[i]!;
    if (curr.value <= prev.value) continue;
    const days = (curr.at.getTime() - prev.at.getTime()) / MS_PER_DAY;
    events.push({ from: prev.at.toISOString(), to: curr.at.toISOString(), gainedM3: round1(curr.value - prev.value + consumptionM3PerDay * days) });
  }
  return events;
}

// ---- Alertas: "<nome>: <fato>. <ação>." ----

type AlertLevel = PlotAlert["level"];

/**
 * Uma ação por (indicador, status). Indicador sem entrada aqui não vira alerta. Replantio só vale até
 * cerca de 30 dias depois do plantio (Embrapa Florestas); num talhão já formado, a falha se confere em campo.
 * A autonomia em dias só informa: o risco de esvaziar fica com os meses até esvaziar, que seguem o ritmo
 * das leituras; no experimento do sétimo ciclo, esse ritmo mostrou como críticos todos os meses críticos.
 */
const ALERT_ACTIONS: Readonly<Record<string, Readonly<Record<AlertLevel, string>>>> = {
  plantingGapPct: { warn: "Verificar as falhas em campo; replantio só até 30 dias do plantio", bad: "Verificar as falhas em campo com urgência" },
  treeChangePct: { warn: "Verificar em campo", bad: "Verificar em campo com urgência" },
  fillPct: { warn: "Acompanhar o nível e priorizar a irrigação", bad: "Reduzir irrigação ou planejar captação" },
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
    case "monthsToEmpty":
      // A faixa, e não o número: no E3, a data errou por meses (Seção V-D do artigo)
      return `pode esvaziar em menos de ${ind.status === "bad" ? "1 mês" : "3 meses"} ${byConsumption ? "no consumo configurado" : "no ritmo atual"}`;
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
  const byConsumption = monthlyRate(type, settings, insight.monthly)?.byConsumption ?? false;
  const alerts: PlotAlert[] = [];
  for (const ind of insight.indicators) {
    if (ind.status !== "warn" && ind.status !== "bad") continue;
    const action = ALERT_ACTIONS[ind.key]?.[ind.status];
    if (!action) continue;
    const fact = alertFact(ind, since, byConsumption);
    // "desde set." já termina em ponto
    alerts.push({ level: ind.status, type, message: `${name}: ${fact}${fact.endsWith(".") ? "" : "."} ${action}.` });
  }
  alerts.push(...dropAlerts(name, type, insight, dropThresholds(settings)));
  return alerts;
}

/**
 * A queda a confirmar avisa em atenção e pede nova imagem; o alerta crítico só sai quando a leitura
 * seguinte confirma a queda, para uma nuvem não mandar ninguém a campo com urgência.
 */
function dropAlerts(name: string, type: string, insight: TypeInsight, t: { readonly warn: number; readonly bad: number }): PlotAlert[] {
  const alerts: PlotAlert[] = [];
  const { pending, confirmedDrop, latest, monthly } = insight;
  const lastMonth = monthly[monthly.length - 1];
  if (pending && !latest) {
    alerts.push({
      level: "warn",
      type,
      message: `${name}: a primeira contagem ficou mais de ${fmt(MAX_UNCONFIRMED_FIRST_GAP * 100)}% abaixo do plantio planejado e aguarda confirmação. Enviar nova imagem ou verificar em campo.`,
    });
  }
  if (pending && latest && lastMonth && latest.value > 0) {
    const drop = round1((1 - pending.value / latest.value) * 100);
    alerts.push({
      level: "warn",
      type,
      message: `${name}: a contagem caiu ${fmt(drop)}% desde ${monthAbbr(lastMonth.month)} e aguarda confirmação. Enviar nova imagem ou verificar em campo.`,
    });
  }
  if (confirmedDrop) {
    const level: AlertLevel | null = confirmedDrop.pct < -t.bad ? "bad" : confirmedDrop.pct < -t.warn ? "warn" : null;
    if (level) {
      alerts.push({
        level,
        type,
        message: `${name}: perdeu ${fmt(Math.abs(confirmedDrop.pct))}% das árvores em ${monthAbbr(confirmedDrop.dropMonth)}, queda confirmada pela leitura seguinte. ${ALERT_ACTIONS.treeChangePct![level]}.`,
      });
    }
  }
  return alerts;
}

const LEVEL_RANK: Readonly<Record<AlertLevel, number>> = { bad: 0, warn: 1 };

/** Mais grave primeiro; `Array.prototype.sort` é estável, então a ordem original vale dentro do mesmo nível. */
export const compareAlerts = (a: PlotAlert, b: PlotAlert): number => LEVEL_RANK[a.level] - LEVEL_RANK[b.level];

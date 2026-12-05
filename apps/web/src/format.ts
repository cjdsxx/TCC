import type { AnalysisStatus, IndicatorStatus, TypeInsights } from "./api";

export const TYPE_LABEL: Record<string, string> = {
  eucalyptus_count: "Eucalipto",
  pool_capacity: "Reservatório",
};

export const METRIC_LABEL: Record<string, string> = {
  tree_count: "Árvores contadas",
  volume_m3: "Volume estimado",
};

export const REFERENCE_LABEL = "Referência (não é medida)";

/** Rótulo do número de uma análise; a referência nunca leva o nome da métrica, para não passar por medida. */
export function metricLabel(metric: string, basis?: "measured" | "reference"): string {
  return basis === "reference" ? REFERENCE_LABEL : (METRIC_LABEL[metric] ?? metric);
}

export const STATUS_LABEL: Record<AnalysisStatus, string> = {
  queued: "Na fila",
  running: "Processando",
  done: "Concluída",
  failed: "Falhou",
};

export const INDICATOR_STATUS_LABEL: Record<IndicatorStatus, string> = {
  ok: "Dentro do esperado",
  warn: "Atenção",
  bad: "Crítico",
  info: "Informativo",
};

const STATUS_RANK: Record<IndicatorStatus, number> = { info: 0, ok: 1, warn: 2, bad: 3 };

export function typeLabel(type: string): string {
  return TYPE_LABEL[type] ?? type;
}

export function isPending(status: AnalysisStatus): boolean {
  return status === "queued" || status === "running";
}

/** Pior status entre os indicadores: bad > warn > ok > info. */
export function worstStatus(statuses: readonly IndicatorStatus[]): IndicatorStatus {
  return statuses.reduce<IndicatorStatus>((worst, s) => (STATUS_RANK[s] > STATUS_RANK[worst] ? s : worst), "info");
}

const number = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });
const date = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
const shortDate = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short" });
const dateTime = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" });

export function fmtNumber(value: number): string {
  return number.format(value);
}

export function fmtValue(value: number, unit: string): string {
  return unit === "%" ? `${number.format(value)}%` : `${fmtNumber(value)} ${unit}`;
}

export function fmtDate(iso: string | number): string {
  return date.format(new Date(iso));
}

export function fmtShortDate(iso: string | number): string {
  return shortDate.format(new Date(iso));
}

export function fmtDateTime(iso: string): string {
  return dateTime.format(new Date(iso));
}

export function fmtSigned(value: number, unit: string): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${fmtValue(value, unit)}`;
}

/** A frase que o produtor lê: para onde o valor vai no ritmo atual. */
export function projectionSentence(insights: TypeInsights): string {
  const { latest, trend, projection, series } = insights;
  if (!latest || series.length < 2) return "Faça uma segunda análise para ver a tendência e a projeção.";
  const unit = latest.unit;
  if (projection?.reachesAt) {
    return `No ritmo atual, atinge ${projection.targetLabel.toLowerCase()} em ${fmtDate(projection.reachesAt)}.`;
  }
  if (projection && trend) {
    return `No ritmo atual (${fmtSigned(trend.perDay, unit)} por dia), não atinge ${projection.targetLabel.toLowerCase()}.`;
  }
  if (trend) return `Tendência de ${fmtSigned(trend.perDay, unit)} por dia.`;
  return "Sem tendência calculada para esta série.";
}

const integer = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });
const DECIMAL_UNITS: ReadonlySet<string> = new Set(["%", "meses", "ha"]);

/** Número do painel mensal: inteiro para árvores e m³, até 1 decimal só para % e meses. */
export function fmtMetric(value: number, unit: string): string {
  const text = DECIMAL_UNITS.has(unit) ? number.format(value) : integer.format(value);
  return unit === "%" ? `${text}%` : unit === "" ? text : `${text} ${unit}`;
}

export interface Delta {
  readonly value: number;
  readonly unit: string;
  /** Variação em %, mostrada entre parênteses quando o valor principal não é em %. */
  readonly pct?: number | null;
  /** Mês de referência já formatado ("set."). */
  readonly vsMonth: string;
}

/** "▲ +2,1%", "▼ −310 m³", "sem mudança". Sinal de menos tipográfico (U+2212). */
export function fmtDelta(value: number, unit: string): string {
  const rounded = DECIMAL_UNITS.has(unit) ? Math.round(value * 10) / 10 : Math.round(value);
  if (rounded === 0) return "sem mudança";
  return `${rounded > 0 ? "▲ +" : "▼ −"}${fmtMetric(Math.abs(rounded), unit)}`;
}

/** "▼ −310 m³ (−5,2%) vs set." */
export function fmtDeltaLine({ value, unit, pct, vsMonth }: Delta): string {
  const main = fmtDelta(value, unit);
  if (main === "sem mudança") return `${main} vs ${vsMonth}`;
  const extra = unit !== "%" && typeof pct === "number" ? ` (${pct > 0 ? "+" : "−"}${fmtMetric(Math.abs(pct), "%")})` : "";
  return `${main}${extra} vs ${vsMonth}`;
}

const dayMonth = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit" });

/** "03/09": para períodos curtos dentro do mesmo ano. */
export function fmtDayMonth(iso: string | number): string {
  return dayMonth.format(new Date(iso));
}

/** Data de chuva "YYYY-MM-DD" ao meio-dia local: evita cair no dia anterior pelo fuso. */
export function rainDayTime(date: string): number {
  return Date.parse(`${date}T12:00:00`);
}

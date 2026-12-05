/** Shapes de /plots/:id/insights e /plots/:id/weather (contrato em docs/mudancas-orientador-2026-10-20.md). */
import type { PlotSettings } from "./api";

export type IndicatorStatus = "ok" | "warn" | "bad" | "info";

export interface Indicator {
  readonly key: string;
  readonly label: string;
  readonly value: number;
  readonly unit: string;
  readonly status: IndicatorStatus;
  readonly hint: string;
}

export interface SeriesPoint {
  readonly analysisId: string;
  readonly at: string;
  readonly value: number;
  readonly unit: string;
}

/** Última leitura de cada mês (docs/design-painel-mensal.md). `month` é "YYYY-MM". */
export interface MonthlyPoint {
  readonly month: string;
  readonly at: string;
  readonly value: number;
  readonly analysisId: string;
}

export interface MonthValue {
  readonly month: string;
  readonly value: number;
}

export interface Comparison {
  readonly current: MonthValue;
  /** Mês imediatamente anterior com leitura, ou null. */
  readonly previous: MonthValue | null;
  readonly delta: number | null;
  /** Em %, null sem mês anterior ou com anterior = 0. */
  readonly deltaPct: number | null;
}

export interface TypeInsights {
  readonly series: readonly SeriesPoint[];
  readonly latest: { readonly value: number; readonly unit: string; readonly at: string } | null;
  readonly trend: { readonly perDay: number } | null;
  readonly projection: { readonly targetValue: number; readonly targetLabel: string; readonly reachesAt: string | null } | null;
  readonly indicators: readonly Indicator[];
  /** Reservatório: intervalos entre análises consecutivas em que o volume subiu. */
  readonly events?: readonly RechargeEvent[];
  /** Opcionais até o servidor publicar o contrato mensal. */
  readonly monthly?: readonly MonthlyPoint[];
  readonly comparison?: Comparison | null;
  /** Próximos 3 meses no ritmo dos três últimos meses lidos, ou no consumo configurado se ainda não há duas leituras mensais; [] sem base. */
  readonly forecast?: readonly MonthValue[];
  /** Referência mais recente, quando nenhuma medida veio depois dela; fica fora da série. */
  readonly latestReference?: SeriesPoint | null;
  /** Leituras barradas pela verificação de plausibilidade: no histórico, fora da série e dos indicadores. */
  readonly suspect?: readonly SuspectReading[];
  /** Última leitura, quando ela caiu mais que o limite e espera a próxima para entrar na série. */
  readonly pending?: SuspectReading | null;
}

export interface SuspectReading extends SeriesPoint {
  readonly reason: string;
}

export interface RechargeEvent {
  readonly from: string;
  readonly to: string;
  readonly gainedM3: number;
}

export interface RainDay {
  /** YYYY-MM-DD */
  readonly date: string;
  readonly precipitationMm: number;
  readonly forecast: boolean;
}

export interface PlotWeather {
  readonly daily: readonly RainDay[];
  readonly past30Mm: number;
  readonly next7Mm: number;
  readonly events: readonly (RechargeEvent & { readonly rainMm: number })[];
  readonly m3PerMm: number | null;
  readonly expectedGainNext7M3: number | null;
}

export interface PlotAlert {
  readonly level: "warn" | "bad";
  readonly type: string;
  readonly message: string;
}

export interface PlotInsights {
  readonly plotId: string;
  readonly name: string;
  readonly areaHa: number;
  readonly settings: PlotSettings;
  readonly byType: Record<string, TypeInsights>;
  readonly alerts: readonly PlotAlert[];
}

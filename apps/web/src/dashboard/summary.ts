/**
 * Agregações do painel mensal. Puras e sem imports de runtime para os testes rodarem
 * com `npx tsx --test src/dashboard/summary.test.ts`.
 */
import type { Comparison, IndicatorStatus, MonthValue, MonthlyPoint, PlotInsights, TypeInsights } from "../insightTypes";

export type PlotStatus = "ok" | "warn" | "bad";

/** Estado da área para o mapa e a legenda: o pior alerta vence; sem alerta é ok. */
export function plotStatus(insights: PlotInsights): PlotStatus {
  if (insights.alerts.some((a) => a.level === "bad")) return "bad";
  return insights.alerts.some((a) => a.level === "warn") ? "warn" : "ok";
}

function indicator(insights: TypeInsights | undefined, key: string): number | null {
  return insights?.indicators.find((i) => i.key === key)?.value ?? null;
}

function statusOf(insights: TypeInsights | undefined, key: string): IndicatorStatus | null {
  return insights?.indicators.find((i) => i.key === key)?.status ?? null;
}

export interface AreaRow {
  readonly plotId: string;
  readonly name: string;
  readonly monthly: readonly MonthlyPoint[];
  readonly forecast: readonly MonthValue[];
  readonly comparison: Comparison | null;
}

function areaRow(insights: PlotInsights, type: TypeInsights | undefined): AreaRow {
  return { plotId: insights.plotId, name: insights.name, monthly: type?.monthly ?? [], forecast: type?.forecast ?? [], comparison: type?.comparison ?? null };
}

export interface EucalyptusRow extends AreaRow {
  readonly changePct: number | null;
  readonly changeStatus: IndicatorStatus | null;
  readonly gapPct: number | null;
  readonly gapStatus: IndicatorStatus | null;
  /** Covas do plantio planejado (densidade × área): o peso do talhão na média das falhas. */
  readonly plannedTrees: number | null;
  readonly woodM3: number | null;
  /** m³ por árvore contada: converte Δ de árvores em Δ de madeira. */
  readonly woodPerTree: number | null;
}

export function toEucalyptusRow(insights: PlotInsights): EucalyptusRow {
  const euc = insights.byType.eucalyptus_count;
  const woodM3 = indicator(euc, "woodVolumeM3");
  const trees = euc?.comparison?.current.value ?? euc?.latest?.value ?? 0;
  const density = indicator(euc, "expectedTreesPerHa");
  return {
    ...areaRow(insights, euc),
    changePct: indicator(euc, "treeChangePct"),
    changeStatus: statusOf(euc, "treeChangePct"),
    gapPct: indicator(euc, "plantingGapPct"),
    gapStatus: statusOf(euc, "plantingGapPct"),
    plannedTrees: density === null ? null : density * insights.areaHa,
    woodM3,
    woodPerTree: woodM3 !== null && trees > 0 ? woodM3 / trees : null,
  };
}

export interface ReservoirRow extends AreaRow {
  readonly capacityM3: number | null;
  readonly fillPct: number | null;
  readonly status: IndicatorStatus | null;
  readonly monthsToEmpty: number | null;
  readonly monthsStatus: IndicatorStatus | null;
}

export function toReservoirRow(insights: PlotInsights): ReservoirRow {
  const pool = insights.byType.pool_capacity;
  const measured = (pool?.monthly ?? []).map((p) => p.value);
  // Mesma regra do servidor: sem capacidade configurada, o maior volume já medido
  const capacity = insights.settings.poolCapacityM3 ?? (measured.length > 0 ? Math.max(...measured) : null);
  return {
    ...areaRow(insights, pool),
    capacityM3: capacity,
    fillPct: indicator(pool, "fillPct"),
    status: statusOf(pool, "fillPct"),
    monthsToEmpty: indicator(pool, "monthsToEmpty"),
    monthsStatus: statusOf(pool, "monthsToEmpty"),
  };
}

export interface TotalDelta {
  /** null quando nenhuma área tem leitura. */
  readonly current: number | null;
  readonly previous: number | null;
  readonly delta: number | null;
  readonly deltaPct: number | null;
  readonly month: string | null;
  readonly previousMonth: string | null;
}

/**
 * Soma o mês atual e o anterior de várias áreas, cada uma multiplicada por um fator
 * (1 para árvores e m³; m³ por árvore para a madeira). O Δ só considera áreas que têm
 * os dois meses, para o total não "cair" só porque uma área ainda não tem mês anterior.
 */
export function sumComparisons(items: readonly { readonly comparison: Comparison | null; readonly factor: number }[]): TotalDelta {
  const withCurrent = items.filter((i) => i.comparison !== null);
  if (withCurrent.length === 0) return { current: null, previous: null, delta: null, deltaPct: null, month: null, previousMonth: null };
  const current = withCurrent.reduce((sum, i) => sum + (i.comparison?.current.value ?? 0) * i.factor, 0);
  const month = withCurrent.map((i) => i.comparison?.current.month ?? "").sort().at(-1) ?? null;
  const paired = withCurrent.filter((i) => i.comparison?.previous !== null);
  if (paired.length === 0) return { current, previous: null, delta: null, deltaPct: null, month, previousMonth: null };
  const previous = paired.reduce((sum, i) => sum + (i.comparison?.previous?.value ?? 0) * i.factor, 0);
  const delta = paired.reduce((sum, i) => sum + ((i.comparison?.current.value ?? 0) - (i.comparison?.previous?.value ?? 0)) * i.factor, 0);
  const previousMonth = paired.map((i) => i.comparison?.previous?.month ?? "").sort().at(-1) ?? null;
  return { current, previous, delta, deltaPct: previous > 0 ? (delta / previous) * 100 : null, month, previousMonth };
}

/**
 * Média ponderada, ignorando áreas sem valor ou sem peso. Nas falhas de plantio, o peso é o plantio
 * planejado: a média dá as covas sem árvore sobre as covas planejadas de todos os talhões.
 */
export function weightedAverage(items: readonly { readonly value: number | null; readonly weight: number | null }[]): number | null {
  const known = items.filter((i): i is { value: number; weight: number } => i.value !== null && i.weight !== null && i.weight > 0);
  const total = known.reduce((sum, i) => sum + i.weight, 0);
  return total === 0 ? null : known.reduce((sum, i) => sum + i.value * i.weight, 0) / total;
}

/** Mês da leitura mais recente entre todas as áreas, ou null sem leituras. */
export function latestMonth(all: readonly PlotInsights[]): string | null {
  const months = all.flatMap((i) => Object.values(i.byType).map((t) => t.comparison?.current.month ?? ""));
  return months.filter((m) => m !== "").sort().at(-1) ?? null;
}

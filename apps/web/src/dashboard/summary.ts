/**
 * Agregações do painel geral. Puras e sem imports de runtime para os testes rodarem
 * com `npx tsx --test src/dashboard/summary.test.ts`.
 */
import type { IndicatorStatus, PlotInsights, TypeInsights } from "../insightTypes";

export interface TimePoint {
  readonly t: number;
  readonly value: number;
}

const MS_PER_DAY = 86_400_000;

/**
 * Soma várias séries no tempo, um ponto por dia. Cada série vale o último valor medido
 * até aquele dia (as análises de cada área não caem no mesmo horário). Começa no primeiro
 * dia em que todas as séries têm medida, para o total não "subir" só porque uma área entrou.
 */
export function sumByDay(series: readonly (readonly TimePoint[])[]): TimePoint[] {
  const nonEmpty = series.filter((s) => s.length > 0).map((s) => [...s].sort((a, b) => a.t - b.t));
  if (nonEmpty.length === 0) return [];
  const dayOf = (t: number) => Math.floor(t / MS_PER_DAY);
  const start = Math.max(...nonEmpty.map((s) => dayOf(s[0]?.t ?? 0)));
  const days = [...new Set(nonEmpty.flatMap((s) => s.map((p) => dayOf(p.t))))].filter((d) => d >= start).sort((a, b) => a - b);
  const cursors = nonEmpty.map(() => -1);

  return days.map((day) => {
    let total = 0;
    nonEmpty.forEach((s, i) => {
      let cursor = cursors[i] ?? -1;
      while (cursor + 1 < s.length && dayOf(s[cursor + 1]?.t ?? Infinity) <= day) cursor++;
      cursors[i] = cursor;
      total += s[cursor]?.value ?? 0;
    });
    // Meio-dia UTC do dia: o ponto cai no dia certo em qualquer fuso do Brasil
    return { t: day * MS_PER_DAY + MS_PER_DAY / 2, value: total };
  });
}

function indicator(insights: TypeInsights | undefined, key: string): number | null {
  return insights?.indicators.find((i) => i.key === key)?.value ?? null;
}

function statusOf(insights: TypeInsights | undefined, key: string): IndicatorStatus | null {
  return insights?.indicators.find((i) => i.key === key)?.status ?? null;
}

export interface ReservoirRow {
  readonly plotId: string;
  readonly name: string;
  readonly volumeM3: number | null;
  readonly capacityM3: number | null;
  readonly fillPct: number | null;
  readonly status: IndicatorStatus | null;
  readonly emptiesAt: string | null;
  readonly series: readonly TimePoint[];
}

export function toReservoirRow(insights: PlotInsights): ReservoirRow {
  const pool = insights.byType.pool_capacity;
  const series = (pool?.series ?? []).map((p) => ({ t: Date.parse(p.at), value: p.value }));
  // Mesma regra do servidor: sem capacidade configurada, o maior volume já medido
  const capacity = insights.settings.poolCapacityM3 ?? (series.length > 0 ? Math.max(...series.map((p) => p.value)) : null);
  return {
    plotId: insights.plotId,
    name: insights.name,
    volumeM3: pool?.latest?.value ?? null,
    capacityM3: capacity,
    fillPct: indicator(pool, "fillPct"),
    status: statusOf(pool, "fillPct"),
    emptiesAt: pool?.projection?.reachesAt ?? null,
    series,
  };
}

export interface ReservoirTotals {
  readonly volumeM3: number;
  readonly capacityM3: number;
  readonly fillPct: number | null;
  /** Percentual do conjunto no tempo: soma dos volumes / soma das capacidades. */
  readonly history: readonly TimePoint[];
}

export function reservoirTotals(rows: readonly ReservoirRow[]): ReservoirTotals {
  const measured = rows.filter((r) => r.volumeM3 !== null && r.capacityM3 !== null && r.capacityM3 > 0);
  const volumeM3 = measured.reduce((sum, r) => sum + (r.volumeM3 ?? 0), 0);
  const capacityM3 = measured.reduce((sum, r) => sum + (r.capacityM3 ?? 0), 0);
  const history = capacityM3 > 0 ? sumByDay(measured.map((r) => r.series)).map((p) => ({ t: p.t, value: (p.value / capacityM3) * 100 })) : [];
  return { volumeM3, capacityM3, fillPct: capacityM3 > 0 ? (volumeM3 / capacityM3) * 100 : null, history };
}

export interface EucalyptusRow {
  readonly plotId: string;
  readonly name: string;
  readonly areaHa: number;
  readonly treesPerHa: number | null;
  readonly expectedTreesPerHa: number | null;
  readonly gapPct: number | null;
  readonly gapStatus: IndicatorStatus | null;
  readonly woodM3: number | null;
  /** Madeira estimada em cada análise: árvores contadas × volume por árvore do talhão. */
  readonly woodSeries: readonly TimePoint[];
}

export function toEucalyptusRow(insights: PlotInsights): EucalyptusRow {
  const euc = insights.byType.eucalyptus_count;
  const woodM3 = indicator(euc, "woodVolumeM3");
  const latestTrees = euc?.latest?.value ?? 0;
  const perTree = woodM3 !== null && latestTrees > 0 ? woodM3 / latestTrees : null;
  return {
    plotId: insights.plotId,
    name: insights.name,
    areaHa: insights.areaHa,
    treesPerHa: indicator(euc, "treesPerHa"),
    expectedTreesPerHa: indicator(euc, "expectedTreesPerHa"),
    gapPct: indicator(euc, "plantingGapPct"),
    gapStatus: statusOf(euc, "plantingGapPct"),
    woodM3,
    woodSeries: perTree === null ? [] : (euc?.series ?? []).map((p) => ({ t: Date.parse(p.at), value: p.value * perTree })),
  };
}

export interface EucalyptusTotals {
  readonly woodM3: number | null;
  /** Média ponderada pela área. */
  readonly treesPerHa: number | null;
  /** Covas vazias sobre o total planejado de todos os talhões medidos. */
  readonly gapPct: number | null;
  readonly woodHistory: readonly TimePoint[];
}

export function eucalyptusTotals(rows: readonly EucalyptusRow[]): EucalyptusTotals {
  const measured = rows.filter((r) => r.treesPerHa !== null && r.areaHa > 0);
  const area = measured.reduce((sum, r) => sum + r.areaHa, 0);
  const trees = measured.reduce((sum, r) => sum + (r.treesPerHa ?? 0) * r.areaHa, 0);
  const planned = measured.reduce((sum, r) => sum + (r.expectedTreesPerHa ?? 0) * r.areaHa, 0);
  const withWood = rows.filter((r) => r.woodM3 !== null);
  return {
    woodM3: withWood.length > 0 ? withWood.reduce((sum, r) => sum + (r.woodM3 ?? 0), 0) : null,
    treesPerHa: area > 0 ? trees / area : null,
    gapPct: planned > 0 ? ((planned - trees) / planned) * 100 : null,
    woodHistory: sumByDay(withWood.map((r) => r.woodSeries)),
  };
}

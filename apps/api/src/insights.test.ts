import assert from "node:assert/strict";
import { test } from "node:test";

import {
  DEFAULT_TREES_PER_HA,
  DEFAULT_WOOD_VOLUME_PER_TREE_M3,
  buildTypeInsight,
  linearTrend,
  projectWhen,
  refillEvents,
  type SeriesPoint,
} from "./insights.js";

const DAY = 86_400_000;
const t0 = new Date("2026-09-01T00:00:00Z");
const daysAfter = (days: number): Date => new Date(t0.getTime() + days * DAY);

function series(values: readonly number[], unit = "u"): SeriesPoint[] {
  return values.map((value, i) => ({ analysisId: `a${i}`, at: daysAfter(i * 7), value, unit }));
}

test("linearTrend: pontos exatamente numa reta recuperam inclinação e intercepto", () => {
  // y = 10 + 2x (x em dias)
  const trend = linearTrend([0, 1, 2, 3].map((d) => ({ at: daysAfter(d), value: 10 + 2 * d })));
  assert.ok(trend);
  assert.ok(Math.abs(trend.perDay - 2) < 1e-9);
  assert.ok(Math.abs(trend.intercept - 10) < 1e-9);
});

test("linearTrend: null com menos de 2 pontos ou todos no mesmo instante", () => {
  assert.equal(linearTrend([]), null);
  assert.equal(linearTrend([{ at: t0, value: 1 }]), null);
  assert.equal(linearTrend([{ at: t0, value: 1 }, { at: t0, value: 5 }]), null);
});

test("projectWhen: cruza o alvo no futuro pela inclinação", () => {
  const when = projectWhen({ perDay: 2, intercept: 0 }, { at: t0, value: 70 }, 80);
  assert.ok(when);
  assert.equal(when.getTime(), daysAfter(5).getTime());
});

test("projectWhen: null quando a inclinação não leva ao alvo", () => {
  assert.equal(projectWhen({ perDay: -1, intercept: 0 }, { at: t0, value: 70 }, 80), null);
  assert.equal(projectWhen({ perDay: 0, intercept: 0 }, { at: t0, value: 70 }, 80), null);
  assert.equal(projectWhen({ perDay: 1, intercept: 0 }, { at: t0, value: 90 }, 80), null);
});

test("buildTypeInsight: série vazia devolve tudo nulo e sem indicadores", () => {
  const insight = buildTypeInsight({ type: "eucalyptus_count", areaHa: 4, settings: {}, series: [] });
  assert.deepEqual(insight, { series: [], latest: null, trend: null, projection: null, indicators: [] });
});

test("buildTypeInsight: série com 1 ponto tem latest e indicadores, mas sem tendência", () => {
  const insight = buildTypeInsight({ type: "pool_capacity", areaHa: 4, settings: {}, series: series([50], "m³") });
  assert.equal(insight.latest?.value, 50);
  assert.equal(insight.trend, null);
  assert.equal(insight.projection?.reachesAt, null);
  assert.equal(insight.indicators[0]?.key, "fillPct");
  assert.deepEqual(insight.events, []);
});

test("eucalyptus_count: densidade, esperado padrão e falha de plantio", () => {
  const insight = buildTypeInsight({
    type: "eucalyptus_count",
    areaHa: 2,
    settings: {},
    series: series([2800, 3000], "árvores"),
  });
  const byKey = Object.fromEntries(insight.indicators.map((i) => [i.key, i]));
  assert.equal(byKey["treesPerHa"]?.value, 1500);
  assert.equal(byKey["expectedTreesPerHa"]?.value, DEFAULT_TREES_PER_HA);
  assert.equal(byKey["plantingGapPct"]?.status, "warn"); // (1667-1500)/1667 = 10,0%
  assert.equal(insight.projection, null);
});

test("eucalyptus_count: settings.expectedTreesPerHa sobrescreve o padrão", () => {
  const insight = buildTypeInsight({
    type: "eucalyptus_count",
    areaHa: 1,
    settings: { expectedTreesPerHa: 1000 },
    series: series([600], "árvores"),
  });
  const gap = insight.indicators.find((i) => i.key === "plantingGapPct");
  assert.equal(gap?.value, 40);
  assert.equal(gap?.status, "bad");
});

test("eucalyptus_count: madeira estimada usa volume padrão por árvore", () => {
  const insight = buildTypeInsight({ type: "eucalyptus_count", areaHa: 2, settings: {}, series: series([3000], "árvores") });
  const byKey = Object.fromEntries(insight.indicators.map((i) => [i.key, i]));
  const expectedM3 = 3000 * DEFAULT_WOOD_VOLUME_PER_TREE_M3;
  assert.equal(byKey["woodVolumeM3"]?.value, Math.round(expectedM3 * 10) / 10);
  assert.equal(byKey["woodVolumeM3"]?.unit, "m³");
  assert.equal(byKey["woodVolumeM3"]?.status, "info");
  assert.equal(byKey["woodVolumePerHa"]?.value, Math.round((expectedM3 / 2) * 10) / 10);
});

test("eucalyptus_count: settings.woodVolumePerTreeM3 sobrescreve o padrão", () => {
  const insight = buildTypeInsight({
    type: "eucalyptus_count",
    areaHa: 4,
    settings: { woodVolumePerTreeM3: 0.25 },
    series: series([2000], "árvores"),
  });
  const byKey = Object.fromEntries(insight.indicators.map((i) => [i.key, i]));
  assert.equal(byKey["woodVolumeM3"]?.value, 500);
  assert.equal(byKey["woodVolumePerHa"]?.value, 125);
});

test("eucalyptus_count: área zero não gera indicadores (sem divisão por zero)", () => {
  const insight = buildTypeInsight({ type: "eucalyptus_count", areaHa: 0, settings: {}, series: series([100]) });
  assert.deepEqual(insight.indicators, []);
});

test("refillEvents: só intervalos consecutivos em que o volume subiu", () => {
  const events = refillEvents(series([9000, 8000, 8600, 8600, 7000, 9500.04], "m³"));
  assert.deepEqual(events, [
    { from: daysAfter(7).toISOString(), to: daysAfter(14).toISOString(), gainedM3: 600 },
    { from: daysAfter(28).toISOString(), to: daysAfter(35).toISOString(), gainedM3: 2500 },
  ]);
  assert.deepEqual(refillEvents(series([5])), []);
});

test("eucalyptus_count: não tem events", () => {
  const insight = buildTypeInsight({ type: "eucalyptus_count", areaHa: 1, settings: {}, series: series([1, 2]) });
  assert.equal(insight.events, undefined);
});

test("pool_capacity: nível, autonomia e projeção de esvaziamento", () => {
  const insight = buildTypeInsight({
    type: "pool_capacity",
    areaHa: 1,
    settings: { poolCapacityM3: 10000, irrigationM3PerDay: 100 },
    series: series([8000, 6000], "m³"),
  });
  const byKey = Object.fromEntries(insight.indicators.map((i) => [i.key, i]));
  assert.equal(byKey["fillPct"]?.value, 60);
  assert.equal(byKey["fillPct"]?.status, "ok");
  assert.equal(byKey["autonomyDays"]?.value, 60);
  assert.equal(byKey["autonomyDays"]?.status, "ok");
  // cai 2000 m³ em 7 dias; 6000 m³ restantes -> 21 dias
  assert.equal(insight.projection?.reachesAt, daysAfter(7 + 21).toISOString());
  assert.deepEqual(insight.events, []);
});

test("pool_capacity: capacidade padrão é o maior valor da série; tendência positiva não projeta", () => {
  const insight = buildTypeInsight({ type: "pool_capacity", areaHa: 1, settings: {}, series: series([2000, 8000], "m³") });
  assert.equal(insight.indicators.length, 1);
  assert.equal(insight.indicators[0]?.value, 100);
  assert.equal(insight.projection?.reachesAt, null);
});

test("tipo desconhecido: só série, latest e tendência", () => {
  const insight = buildTypeInsight({ type: "outro", areaHa: 1, settings: {}, series: series([1, 2]) });
  assert.equal(insight.series.length, 2);
  assert.ok(insight.trend);
  assert.equal(insight.projection, null);
  assert.deepEqual(insight.indicators, []);
});

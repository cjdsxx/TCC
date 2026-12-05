// Rodar com: npx tsx --test src/dashboard/summary.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";

import type { Comparison, PlotInsights } from "../insightTypes";
import { latestMonth, plotStatus, sumComparisons, toReservoirRow, weightedAverage } from "./summary";

const cmp = (current: number, previous: number | null, month = "2026-10"): Comparison => ({
  current: { month, value: current },
  previous: previous === null ? null : { month: "2026-09", value: previous },
  delta: previous === null ? null : current - previous,
  deltaPct: previous ? ((current - previous) / previous) * 100 : null,
});

test("sumComparisons soma o mês atual de todos e o Δ só de quem tem mês anterior", () => {
  const total = sumComparisons([
    { comparison: cmp(1000, 900), factor: 1 },
    { comparison: cmp(500, null), factor: 1 },
    { comparison: null, factor: 1 },
  ]);
  assert.equal(total.current, 1500);
  assert.equal(total.previous, 900);
  assert.equal(total.delta, 100);
  assert.ok(Math.abs((total.deltaPct ?? 0) - 11.11) < 0.01);
  assert.equal(total.month, "2026-10");
  assert.equal(total.previousMonth, "2026-09");
});

test("sumComparisons aplica o fator (madeira = árvores × m³ por árvore)", () => {
  const total = sumComparisons([{ comparison: cmp(1000, 800), factor: 0.5 }]);
  assert.equal(total.current, 500);
  assert.equal(total.delta, 100);
});

test("sumComparisons sem leituras devolve tudo null", () => {
  assert.deepEqual(sumComparisons([{ comparison: null, factor: 1 }]), { current: null, previous: null, delta: null, deltaPct: null, month: null, previousMonth: null });
});

const insights = (over: Partial<PlotInsights>): PlotInsights => ({ plotId: "p", name: "Área", areaHa: 1, settings: {}, byType: {}, alerts: [], ...over });

test("plotStatus: pior alerta vence, sem alerta é ok", () => {
  assert.equal(plotStatus(insights({})), "ok");
  assert.equal(plotStatus(insights({ alerts: [{ level: "warn", type: "x", message: "" }] })), "warn");
  assert.equal(plotStatus(insights({ alerts: [{ level: "warn", type: "x", message: "" }, { level: "bad", type: "x", message: "" }] })), "bad");
});

test("toReservoirRow usa a capacidade configurada ou o maior volume medido", () => {
  const pool = { series: [], latest: null, trend: null, projection: null, indicators: [], monthly: [{ month: "2026-09", at: "", value: 800, analysisId: "a" }, { month: "2026-10", at: "", value: 600, analysisId: "b" }] };
  assert.equal(toReservoirRow(insights({ byType: { pool_capacity: pool } })).capacityM3, 800);
  assert.equal(toReservoirRow(insights({ settings: { poolCapacityM3: 5000 }, byType: { pool_capacity: pool } })).capacityM3, 5000);
});

test("weightedAverage pondera pelo plantio e ignora área sem valor; latestMonth pega o mês mais recente entre as áreas", () => {
  // 6,3% de falhas em 9.000 covas e 20,7% em 10.000: 13,9%, e não a média simples de 13,5%
  assert.equal(Math.round((weightedAverage([{ value: 6.3, weight: 9000 }, { value: 20.7, weight: 10000 }]) ?? 0) * 10) / 10, 13.9);
  assert.equal(weightedAverage([{ value: 10, weight: 100 }, { value: null, weight: 100 }, { value: 30, weight: null }]), 10);
  assert.equal(weightedAverage([{ value: null, weight: 1 }]), null);
  const a = insights({ byType: { eucalyptus_count: { series: [], latest: null, trend: null, projection: null, indicators: [], comparison: cmp(1, null, "2026-09") } } });
  const b = insights({ byType: { pool_capacity: { series: [], latest: null, trend: null, projection: null, indicators: [], comparison: cmp(1, null, "2026-10") } } });
  assert.equal(latestMonth([a, b]), "2026-10");
  assert.equal(latestMonth([insights({})]), null);
});

import assert from "node:assert/strict";
import { test } from "node:test";

import { computeStages, median, percentile, summarize } from "./bench.js";

test("median: ímpar, par e vazio", () => {
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([4, 1, 3, 2]), 2.5);
  assert.ok(Number.isNaN(median([])));
});

test("percentile: p95 por nearest-rank", () => {
  const values = Array.from({ length: 100 }, (_, i) => i + 1);
  assert.equal(percentile(values, 95), 95);
  assert.equal(percentile([10], 95), 10);
  assert.equal(percentile([5, 1], 50), 1);
});

test("computeStages: etapas a partir das datas do DTO e soma captureMs no total", () => {
  const stages = computeStages(
    {
      params: { captureMs: 700 },
      createdAt: "2026-10-16T10:00:00.000Z",
      startedAt: "2026-10-16T10:00:01.000Z",
      finishedAt: "2026-10-16T10:00:31.000Z",
    },
    32_000,
  );
  assert.deepEqual(stages, { captureMs: 700, queueMs: 1000, processMs: 30_000, totalMs: 31_700, wallMs: 32_000 });
});

test("computeStages: sem params usa captureMs 0; sem finishedAt lança", () => {
  const base = { params: null, createdAt: "2026-10-16T10:00:00.000Z", startedAt: "2026-10-16T10:00:01.000Z" };
  assert.equal(computeStages({ ...base, finishedAt: "2026-10-16T10:00:02.000Z" }, 1).captureMs, 0);
  assert.throws(() => computeStages({ ...base, finishedAt: null }, 1), /startedAt\/finishedAt/);
});

test("summarize: n, mediana e p95 por etapa", () => {
  const run = (ms: number) => ({ captureMs: ms, queueMs: ms, processMs: ms, totalMs: ms, wallMs: ms });
  const summary = summarize([run(10), run(30), run(20)]);
  assert.equal(summary.totalMs.n, 3);
  assert.equal(summary.totalMs.median, 20);
  assert.equal(summary.totalMs.p95, 30);
});

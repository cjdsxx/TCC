// Rodar com: npx tsx --test src/dashboard/summary.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";

import { reservoirTotals, sumByDay, type ReservoirRow } from "./summary";

const day = (d: number, hour = 10) => Date.UTC(2026, 8, d, hour);

test("sumByDay carrega o último valor de cada série e começa quando todas têm medida", () => {
  const a = [
    { t: day(1), value: 100 },
    { t: day(8), value: 80 },
  ];
  const b = [
    { t: day(3, 15), value: 50 },
    { t: day(10), value: 70 },
  ];
  const total = sumByDay([a, b]);
  assert.deepEqual(
    total.map((p) => p.value),
    [150, 130, 150], // dia 3: 100+50; dia 8: 80+50; dia 10: 80+70
  );
  assert.equal(new Date(total[0]?.t ?? 0).getUTCDate(), 3);
});

test("sumByDay junta medidas do mesmo dia e ignora séries vazias", () => {
  const total = sumByDay([[{ t: day(1, 8), value: 1 }, { t: day(1, 18), value: 2 }], []]);
  assert.deepEqual(total.map((p) => p.value), [2]);
  assert.deepEqual(sumByDay([]), []);
});

const row = (volume: number | null, capacity: number | null, series: ReservoirRow["series"] = []): ReservoirRow => ({
  plotId: String(Math.random()),
  name: "R",
  volumeM3: volume,
  capacityM3: capacity,
  fillPct: null,
  status: null,
  emptiesAt: null,
  series,
});

test("reservoirTotals: percentual total é soma dos volumes sobre soma das capacidades", () => {
  const totals = reservoirTotals([
    row(300, 1000, [{ t: day(1), value: 300 }]),
    row(100, 200, [{ t: day(1), value: 100 }]),
    row(null, null),
  ]);
  assert.equal(totals.volumeM3, 400);
  assert.equal(totals.capacityM3, 1200);
  assert.ok(Math.abs((totals.fillPct ?? 0) - 33.33) < 0.01);
  assert.ok(Math.abs((totals.history[0]?.value ?? 0) - 33.33) < 0.01);
});

test("reservoirTotals sem nenhum medido", () => {
  const totals = reservoirTotals([row(null, null)]);
  assert.equal(totals.fillPct, null);
  assert.deepEqual(totals.history, []);
});

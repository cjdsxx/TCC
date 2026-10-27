// Rodar com: npx tsx --test src/components/monthlyRows.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";

import { buildMonthRows, currentMonthOf, forecastRange, niceTicks, seriesColor } from "./monthlyRows";

const a = {
  id: "a",
  name: "A",
  points: [
    { month: "2026-08", value: 10 },
    { month: "2026-09", value: 12 },
  ],
  forecast: [
    { month: "2026-10", value: 14 },
    { month: "2026-11", value: 16 },
  ],
};
const b = { id: "b", name: "B", points: [{ month: "2026-09", value: 5 }], forecast: [] };

test("buildMonthRows une os meses e repete o último medido na projeção", () => {
  const rows = buildMonthRows([a, b]);
  assert.deepEqual(
    rows.map((r) => r.month),
    ["2026-08", "2026-09", "2026-10", "2026-11"],
  );
  assert.equal(rows[1]?.a, 12);
  assert.equal(rows[1]?.["a:f"], 12);
  assert.equal(rows[2]?.a, null);
  assert.equal(rows[2]?.["a:f"], 14);
  assert.equal(rows[0]?.b, null);
  assert.equal(rows[1]?.["b:f"], null);
});

test("currentMonthOf e forecastRange", () => {
  assert.equal(currentMonthOf([a, b]), "2026-09");
  assert.equal(currentMonthOf([{ ...b, points: [] }]), null);
  assert.deepEqual(forecastRange([a, b]), { from: "2026-10", to: "2026-11" });
  assert.equal(forecastRange([b]), null);
});

test("niceTicks cobre a faixa com passos redondos", () => {
  assert.deepEqual(niceTicks(15200, 19000), [15000, 16000, 17000, 18000, 19000]);
  assert.deepEqual(niceTicks(18415, 18985), [18400, 18600, 18800, 19000]);
  assert.deepEqual(niceTicks(0.4, 2.3), [0, 0.5, 1, 1.5, 2, 2.5]);
  assert.deepEqual(niceTicks(7, 7), [7]);
});

test("seriesColor: primeira é a cor do tipo, depois a paleta categórica", () => {
  assert.equal(seriesColor(0), "var(--series)");
  assert.equal(seriesColor(1), "var(--cat-2)");
  assert.equal(seriesColor(3), "var(--cat-4)");
});

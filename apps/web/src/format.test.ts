// Rodar com: npx tsx --test src/format.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";

import { fmtDayMonth, fmtDelta, fmtDeltaLine, fmtMetric, metricLabel, rainDayTime } from "./format";
import { fmtMonth, fmtMonthLong, fmtMonthShort, monthName, monthOf, nextMonth } from "./months";

test("meses: curto, com ano, por extenso, seguinte", () => {
  assert.equal(fmtMonthShort("2026-10"), "out.");
  assert.equal(fmtMonth("2026-10"), "out. 2026");
  assert.equal(fmtMonthLong("2026-10"), "outubro de 2026");
  assert.equal(monthName("2026-11"), "novembro");
  assert.equal(nextMonth("2026-10"), "2026-11");
  assert.equal(nextMonth("2026-12"), "2027-01");
  assert.equal(monthOf("2026-03-31"), "2026-03");
  assert.throws(() => fmtMonth("2026-13"));
});

test("fmtMetric: inteiro para árvores e m³, 1 decimal para % e meses", () => {
  assert.equal(fmtMetric(15415.4, "árvores"), "15.415 árvores");
  assert.equal(fmtMetric(2631.6, "m³"), "2.632 m³");
  assert.equal(fmtMetric(2.06, "%"), "2,1%");
  assert.equal(fmtMetric(0.4, "meses"), "0,4 meses");
});

test("fmtDelta: seta, sinal e 'sem mudança' quando arredonda a zero", () => {
  assert.equal(fmtDelta(2.06, "%"), "▲ +2,1%");
  assert.equal(fmtDelta(-310.4, "m³"), "▼ −310 m³");
  assert.equal(fmtDelta(0.3, "árvores"), "sem mudança");
  assert.equal(fmtDelta(-0.04, "%"), "sem mudança");
});

test("fmtDeltaLine junta o percentual e o mês de referência", () => {
  assert.equal(fmtDeltaLine({ value: -310, unit: "m³", pct: -5.21, vsMonth: "set." }), "▼ −310 m³ (−5,2%) vs set.");
  assert.equal(fmtDeltaLine({ value: 2.1, unit: "%", pct: null, vsMonth: "set." }), "▲ +2,1% vs set.");
  assert.equal(fmtDeltaLine({ value: 0, unit: "m³", pct: 0, vsMonth: "set." }), "sem mudança vs set.");
});

test("metricLabel: a referência não leva o nome da métrica", () => {
  assert.equal(metricLabel("tree_count"), "Árvores contadas");
  assert.equal(metricLabel("tree_count", "measured"), "Árvores contadas");
  assert.equal(metricLabel("tree_count", "reference"), "Referência (não é medida)");
  assert.equal(metricLabel("green_fraction"), "green_fraction");
});

test("dia da chuva: a data sem hora é lida ao meio-dia local e mostra o próprio dia", () => {
  assert.equal(fmtDayMonth(rainDayTime("2026-12-05")), "05/12");
  assert.equal(fmtDayMonth(rainDayTime("2027-01-01")), "01/01");
});

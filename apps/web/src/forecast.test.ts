import assert from "node:assert/strict";
import { test } from "node:test";

import type { PlotWeather, TypeInsights } from "./api";
import { buildRainForecast, sumRainByMonth } from "./forecast";

const weather = (m3PerMm: number | null): PlotWeather => ({
  daily: [
    { date: "2026-10-19", precipitationMm: 5, forecast: false },
    { date: "2026-10-21", precipitationMm: 10, forecast: true },
    { date: "2026-10-22", precipitationMm: 0, forecast: true },
    { date: "2026-10-23", precipitationMm: 20, forecast: true },
  ],
  past30Mm: 5,
  next7Mm: 30,
  events: [],
  m3PerMm,
  expectedGainNext7M3: m3PerMm === null ? null : 30 * m3PerMm,
});

const insights = (perDay: number, reachesAt: string | null): TypeInsights => ({
  series: [],
  latest: null,
  trend: { perDay },
  projection: { targetValue: 0, targetLabel: "Reservatório vazio", reachesAt },
  indicators: [],
});

test("só dias de previsão entram, com ganho por mm e totais", () => {
  const f = buildRainForecast(weather(50), insights(-100, "2026-11-01T00:00:00.000Z"));
  assert.equal(f.days.length, 3);
  assert.equal(f.days[0]?.gainM3, 500);
  assert.equal(f.totalMm, 30);
  assert.equal(f.totalGainM3, 1500);
});

test("chuva prevista adia o esvaziamento pelo ganho dividido pelo consumo diário", () => {
  const f = buildRainForecast(weather(50), insights(-100, "2026-11-01T00:00:00.000Z"));
  assert.equal(f.extraDays, 15);
  assert.equal(f.emptiesAtWithRain, "2026-11-16T00:00:00.000Z");
});

test("o adiamento é de dias inteiros, e a data com chuva fica exatamente esse número de dias depois", () => {
  // 1500 m³ a 700 m³ por dia = 2,14 dias, arredondados para 2: a data com chuva fica 2 dias depois, na mesma hora
  const f = buildRainForecast(weather(50), insights(-700, "2026-12-22T23:00:00.000Z"));
  assert.equal(f.extraDays, 2);
  assert.equal(f.emptiesAtWithRain, "2026-12-24T23:00:00.000Z");
});

test("sem taxa m³/mm não há ganho nem adiamento", () => {
  const f = buildRainForecast(weather(null), insights(-100, "2026-11-01T00:00:00.000Z"));
  assert.equal(f.totalGainM3, null);
  assert.equal(f.days[0]?.gainM3, null);
  assert.equal(f.emptiesAtWithRain, null);
});

test("sem projeção de esvaziamento, ou com volume subindo, não há adiamento", () => {
  assert.equal(buildRainForecast(weather(50), insights(-100, null)).emptiesAtWithRain, null);
  assert.equal(buildRainForecast(weather(50), insights(20, "2026-11-01T00:00:00.000Z")).extraDays, null);
});

test("sumRainByMonth soma só a chuva medida, por mês, em ordem", () => {
  const months = sumRainByMonth([
    { date: "2026-10-02", precipitationMm: 4, forecast: false },
    { date: "2026-09-30", precipitationMm: 6, forecast: false },
    { date: "2026-10-05", precipitationMm: 1.5, forecast: false },
    { date: "2026-10-30", precipitationMm: 99, forecast: true },
  ]);
  assert.deepEqual(months, [
    { month: "2026-09", mm: 6 },
    { month: "2026-10", mm: 5.5 },
  ]);
});

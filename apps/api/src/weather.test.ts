import assert from "node:assert/strict";
import { test } from "node:test";

import { WeatherError, buildWeather, parseOpenMeteo, rainBetween, type DailyRain } from "./weather.js";

function day(date: string, precipitationMm: number, forecast = false): DailyRain {
  return { date, precipitationMm, forecast };
}

test("parseOpenMeteo: descarta dias nulos e marca previsão pelo dia local", () => {
  const raw = {
    utc_offset_seconds: -10_800,
    daily: { time: ["2026-10-18", "2026-10-19", "2026-10-20", "2026-10-21"], precipitation_sum: [null, 2.5, 0, 7] },
  };
  // 01:00 UTC de 21/10 ainda é 20/10 em -03:00
  const { daily, today } = parseOpenMeteo(raw, new Date("2026-10-21T01:00:00Z"));
  assert.equal(today, "2026-10-20");
  assert.deepEqual(daily, [day("2026-10-19", 2.5), day("2026-10-20", 0), day("2026-10-21", 7, true)]);
});

test("parseOpenMeteo: resposta fora do formato vira WeatherError", () => {
  assert.throws(() => parseOpenMeteo({ error: true, reason: "x" }, new Date()), WeatherError);
  assert.throws(
    () => parseOpenMeteo({ utc_offset_seconds: 0, daily: { time: ["2026-10-20"], precipitation_sum: [] } }, new Date()),
    WeatherError,
  );
});

test("rainBetween: soma dias depois da primeira análise até o dia da segunda", () => {
  const daily = [day("2026-10-01", 5), day("2026-10-02", 3), day("2026-10-03", 4), day("2026-10-04", 9)];
  assert.equal(rainBetween(daily, "2026-10-01T12:00:00.000Z", "2026-10-03T12:00:00.000Z"), 7);
  assert.equal(rainBetween(daily, "2026-10-04T00:00:00.000Z", "2026-10-05T00:00:00.000Z"), 0);
});

test("buildWeather: acumulados, eventos cruzados com chuva, m³/mm e ganho esperado", () => {
  const daily = [
    day("2026-09-01", 50), // fora dos 30 dias
    day("2026-09-25", 10),
    day("2026-09-26", 10),
    day("2026-10-10", 5),
    day("2026-10-20", 0),
    day("2026-10-21", 4, true),
    day("2026-10-22", 6, true),
  ];
  const refills = [
    { from: "2026-09-24T12:00:00.000Z", to: "2026-09-27T12:00:00.000Z", gainedM3: 1000 }, // 20 mm
    { from: "2026-10-09T12:00:00.000Z", to: "2026-10-11T12:00:00.000Z", gainedM3: 500 }, // 5 mm
    { from: "2026-10-12T12:00:00.000Z", to: "2026-10-14T12:00:00.000Z", gainedM3: 300 }, // sem chuva: fica fora da razão
    { from: "2026-08-01T12:00:00.000Z", to: "2026-09-02T12:00:00.000Z", gainedM3: 900 }, // antes do primeiro dia com dado
  ];
  const weather = buildWeather(daily, "2026-10-20", refills);
  assert.equal(weather.past30Mm, 25);
  assert.equal(weather.next7Mm, 10);
  assert.deepEqual(
    weather.events.map((e) => e.rainMm),
    [20, 5, 0],
  );
  assert.equal(weather.m3PerMm, 60); // (1000 + 500) / (20 + 5)
  assert.equal(weather.expectedGainNext7M3, 600);
});

test("buildWeather: sem recarga com chuva, m³/mm e ganho esperado são null", () => {
  const weather = buildWeather([day("2026-10-20", 0), day("2026-10-21", 3, true)], "2026-10-20", [
    { from: "2026-10-20T00:00:00.000Z", to: "2026-10-20T12:00:00.000Z", gainedM3: 100 },
  ]);
  assert.equal(weather.m3PerMm, null);
  assert.equal(weather.expectedGainNext7M3, null);
  assert.equal(weather.events.length, 1);
});

test("buildWeather: sem dados de chuva não inventa eventos", () => {
  const weather = buildWeather([], "2026-10-20", [{ from: "2026-10-01T00:00:00Z", to: "2026-10-02T00:00:00Z", gainedM3: 1 }]);
  assert.deepEqual(weather.events, []);
  assert.equal(weather.past30Mm, 0);
});

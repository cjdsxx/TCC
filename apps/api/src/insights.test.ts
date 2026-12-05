import assert from "node:assert/strict";
import { test } from "node:test";

import {
  DEFAULT_TREES_PER_HA,
  DEFAULT_WOOD_VOLUME_PER_TREE_M3,
  addMonths,
  buildAlerts,
  buildTypeInsight,
  compareAlerts,
  compareMonths,
  forecastMonths,
  imageTakenAt,
  monthKey,
  monthlySeries,
  refillEvents,
  seriesByType,
  type DoneAnalysis,
  type Indicator,
  type MonthlyPoint,
  type PlotAlert,
  type SeriesPoint,
} from "./insights.js";

const DAY = 86_400_000;
const t0 = new Date("2026-09-01T12:00:00Z");
const daysAfter = (days: number): Date => new Date(t0.getTime() + days * DAY);

function series(values: readonly number[], unit = "u"): SeriesPoint[] {
  return values.map((value, i) => ({ analysisId: `a${i}`, at: daysAfter(i * 7), value, unit }));
}

/** Uma leitura por mês a partir de março de 2026, no dia 28 às 10h locais. */
function monthlySeriesOf(values: readonly number[], unit = "u"): SeriesPoint[] {
  return values.map((value, i) => ({
    analysisId: `m${i}`,
    at: new Date(`${addMonths("2026-03", i)}-28T13:00:00Z`),
    value,
    unit,
  }));
}

const monthlyOf = (values: readonly number[]): MonthlyPoint[] => monthlySeries(monthlySeriesOf(values));
const byKey = (insight: { indicators: readonly Indicator[] }): Record<string, Indicator> =>
  Object.fromEntries(insight.indicators.map((i) => [i.key, i]));

test("buildTypeInsight: série vazia devolve tudo nulo e sem indicadores", () => {
  const insight = buildTypeInsight({ type: "eucalyptus_count", areaHa: 4, settings: {}, series: [] });
  assert.deepEqual(insight, {
    series: [],
    latest: null,
    trend: null,
    projection: null,
    monthly: [],
    comparison: null,
    forecast: [],
    indicators: [],
    latestReference: null,
    suspect: [],
    pending: null,
    confirmedDrop: null,
  });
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
    series: series([3000, 3000], "árvores"),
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
    // 40% de falhas: a primeira leitura espera a segunda, que a confirma no mesmo nível
    series: series([600, 600], "árvores"),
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
    series: series([6000], "árvores"),
  });
  const byKey = Object.fromEntries(insight.indicators.map((i) => [i.key, i]));
  assert.equal(byKey["woodVolumeM3"]?.value, 1500);
  assert.equal(byKey["woodVolumePerHa"]?.value, 375);
});

test("eucalyptus_count: área zero não gera indicadores (sem divisão por zero)", () => {
  const insight = buildTypeInsight({ type: "eucalyptus_count", areaHa: 0, settings: {}, series: series([100]) });
  assert.deepEqual(insight.indicators, []);
});

test("eucalyptus_count: primeira leitura com falhas acima de 25% espera a segunda, com aviso em atenção", () => {
  const settings = { expectedTreesPerHa: 1000 };
  const insight = buildTypeInsight({ type: "eucalyptus_count", areaHa: 1, settings, series: series([600], "árvores") });
  assert.equal(insight.latest, null);
  assert.deepEqual(insight.indicators, []);
  assert.match(insight.pending?.reason ?? "", /ficou 40% abaixo do plantio planejado e espera a próxima imagem/);
  assert.deepEqual(
    buildAlerts({ name: "T", type: "eucalyptus_count", insight, settings }).map((a) => [a.level, a.message]),
    [["warn", "T: a primeira contagem ficou mais de 25% abaixo do plantio planejado e aguarda confirmação. Enviar nova imagem ou verificar em campo."]],
  );
});

test("eucalyptus_count: segunda leitura perto do plantio desmente a primeira, sem alerta crítico", () => {
  const settings = { expectedTreesPerHa: 1000 };
  const insight = buildTypeInsight({ type: "eucalyptus_count", areaHa: 1, settings, series: series([600, 950], "árvores") });
  assert.deepEqual(insight.series.map((p) => p.value), [950]);
  assert.match(insight.suspect[0]?.reason ?? "", /ficou 40% abaixo do plantio planejado e a leitura seguinte ficou mais perto dele/);
  assert.equal(insight.pending, null);
  assert.deepEqual(buildAlerts({ name: "T", type: "eucalyptus_count", insight, settings }), []);
});

test("eucalyptus_count: segunda leitura no nível da primeira a confirma, e as falhas alertam um mês depois", () => {
  const settings = { expectedTreesPerHa: 1000 };
  const insight = buildTypeInsight({ type: "eucalyptus_count", areaHa: 1, settings, series: series([600, 610], "árvores") });
  assert.deepEqual(insight.series.map((p) => p.value), [600, 610]);
  assert.equal(insight.confirmedDrop, null);
  assert.deepEqual(
    buildAlerts({ name: "T", type: "eucalyptus_count", insight, settings }).map((a) => [a.level, a.message]),
    [["bad", "T: 39% de falhas de plantio. Verificar as falhas em campo com urgência."]],
  );
});

test("eucalyptus_count: primeira leitura com falhas de até 25% entra direto na série", () => {
  const insight = buildTypeInsight({ type: "eucalyptus_count", areaHa: 1, settings: { expectedTreesPerHa: 1000 }, series: series([760], "árvores") });
  assert.deepEqual(insight.series.map((p) => p.value), [760]);
  assert.equal(insight.pending, null);
});

test("eucalyptus_count: limiares de queda configurados mudam a situação, o alerta e a confirmação", () => {
  // 9 ha com 15.000 árvores e queda de 4,1% no mês: com o padrão (2 e 5%), atenção; com 5 e 8%, nada
  const series = monthlySeriesOf([15415, 14783], "árvores");
  const padrao = buildTypeInsight({ type: "eucalyptus_count", areaHa: 9, settings: {}, series });
  assert.equal(byKey(padrao)["treeChangePct"]?.status, "warn");
  const settings = { dropWarnPct: 5, dropBadPct: 8 };
  const largo = buildTypeInsight({ type: "eucalyptus_count", areaHa: 9, settings, series });
  assert.equal(byKey(largo)["treeChangePct"]?.status, "ok");
  assert.deepEqual(buildAlerts({ name: "T", type: "eucalyptus_count", insight: largo, settings }), []);
  // Queda de 6%: com o padrão, fica a confirmar; com crítico em 8%, entra na série em atenção
  const seis = monthlySeriesOf([15000, 14100], "árvores");
  assert.notEqual(buildTypeInsight({ type: "eucalyptus_count", areaHa: 9, settings: {}, series: seis }).pending, null);
  const comLimiar = buildTypeInsight({ type: "eucalyptus_count", areaHa: 9, settings, series: seis });
  assert.equal(comLimiar.pending, null);
  assert.equal(byKey(comLimiar)["treeChangePct"]?.status, "warn");
});

test("refillEvents: só intervalos consecutivos em que o volume subiu", () => {
  const events = refillEvents(series([9000, 8000, 8600, 8600, 7000, 9500.04], "m³"));
  assert.deepEqual(events, [
    { from: daysAfter(7).toISOString(), to: daysAfter(14).toISOString(), gainedM3: 600 },
    { from: daysAfter(28).toISOString(), to: daysAfter(35).toISOString(), gainedM3: 2500 },
  ]);
  assert.deepEqual(refillEvents(series([5])), []);
});

test("refillEvents: com o consumo configurado, o ganho soma o consumo do intervalo", () => {
  // 8000 -> 8600 em 7 dias, consumindo 100 m³ por dia: entraram 600 + 700 m³
  const events = refillEvents(series([9000, 8000, 8600], "m³"), 100);
  assert.deepEqual(events.map((e) => e.gainedM3), [1300]);
});

test("eucalyptus_count: não tem events", () => {
  const insight = buildTypeInsight({ type: "eucalyptus_count", areaHa: 1, settings: {}, series: series([1, 2]) });
  assert.equal(insight.events, undefined);
});

test("pool_capacity: com uma leitura mensal só, autonomia e esvaziamento vêm do consumo configurado", () => {
  const insight = buildTypeInsight({
    type: "pool_capacity",
    areaHa: 1,
    settings: { poolCapacityM3: 10000, irrigationM3PerDay: 100 },
    series: series([8000, 6000], "m³"),
  });
  const ind = byKey(insight);
  assert.equal(ind["fillPct"]?.value, 60);
  assert.equal(ind["fillPct"]?.status, "ok");
  assert.equal(ind["autonomyDays"]?.value, 60);
  // As duas leituras caem no mesmo mês: sem duas leituras mensais, vale o consumo.
  // 6000 m³ / 100 m³ por dia = 60 dias ≈ 2,0 meses, independentemente da queda observada (2000 m³ em 7 dias)
  assert.equal(ind["monthsToEmpty"]?.value, 2);
  // A autonomia só informa; a situação fica com os meses até esvaziar
  assert.equal(ind["autonomyDays"]?.status, "info");
  assert.equal(ind["monthsToEmpty"]?.status, "warn");
  assert.equal(insight.projection?.reachesAt, daysAfter(7 + 60).toISOString());
  assert.deepEqual(insight.events, []);
});

test("pool_capacity: a autonomia só informa, e a situação pelo consumo fica com os meses até esvaziar", () => {
  const statuses = (volume: number): (string | undefined)[] => {
    const ind = byKey(
      buildTypeInsight({ type: "pool_capacity", areaHa: 1, settings: { poolCapacityM3: 10000, irrigationM3PerDay: 100 }, series: series([volume], "m³") }),
    );
    return [ind["autonomyDays"]?.status, ind["monthsToEmpty"]?.status];
  };
  assert.deepEqual(statuses(2500), ["info", "bad"]); // 25 dias
  assert.deepEqual(statuses(3100), ["info", "warn"]); // 31 dias, pouco mais de 1 mês
  assert.deepEqual(statuses(9200), ["info", "ok"]); // 92 dias, pouco mais de 3 meses
});

test("pool_capacity: sem consumo configurado, esvaziamento e monthsToEmpty seguem os três últimos meses", () => {
  const insight = buildTypeInsight({
    type: "pool_capacity",
    areaHa: 1,
    settings: { poolCapacityM3: 20000 },
    series: monthlySeriesOf([15000, 14000, 12000, 9000, 6000], "m³"),
  });
  const ind = byKey(insight);
  assert.equal(ind["autonomyDays"], undefined);
  // os três últimos meses caem 3000 m³ por mês; 6000 m³ restantes -> 2 meses, sem o ritmo lento do início
  assert.equal(ind["monthsToEmpty"]?.value, 2);
  assert.equal(ind["monthsToEmpty"]?.status, "warn");
  assert.equal(insight.projection?.reachesAt, new Date(new Date(insight.latest!.at).getTime() + 2 * 30.44 * DAY).toISOString());
  assert.deepEqual(insight.forecast.map((f) => f.value), [3000, 0, 0]);
});

test("pool_capacity: depois de uma recarga, os três últimos meses sobem e não há previsão de esvaziamento", () => {
  const insight = buildTypeInsight({
    type: "pool_capacity",
    areaHa: 1,
    settings: { poolCapacityM3: 10000 },
    series: monthlySeriesOf([9000, 8000, 7000, 6000, 9000, 9500], "m³"),
  });
  assert.equal(byKey(insight)["monthsToEmpty"], undefined);
  assert.equal(insight.projection?.reachesAt, null);
  // a reta de todos os meses ainda desceria; a projeção sobe 1750 por mês até a capacidade
  assert.deepEqual(insight.forecast.map((f) => f.value), [10000, 10000, 10000]);
});

test("pool_capacity: com uma leitura mensal só, a projeção desce no consumo configurado", () => {
  const insight = buildTypeInsight({
    type: "pool_capacity",
    areaHa: 1,
    settings: { poolCapacityM3: 10000, irrigationM3PerDay: 50 },
    series: monthlySeriesOf([7000], "m³"),
  });
  // 50 m³ por dia × 30,44 dias = 1522 m³ por mês
  assert.deepEqual(insight.forecast.map((f) => f.value), [5478, 3956, 2434]);
  assert.ok(Math.abs((insight.trend?.perDay ?? 0) + 50) < 1e-9);
});

test("pool_capacity: com duas leituras mensais, o ritmo delas vale mesmo com o consumo configurado", () => {
  const settings = { poolCapacityM3: 10000, irrigationM3PerDay: 100 };
  const insight = buildTypeInsight({ type: "pool_capacity", areaHa: 1, settings, series: monthlySeriesOf([2000, 2500], "m³") });
  const ind = byKey(insight);
  // O volume subiu 500 m³ no mês: a projeção sobe, e não há data de esvaziamento, apesar dos 100 m³/dia
  assert.deepEqual(insight.forecast.map((f) => f.value), [3000, 3500, 4000]);
  assert.equal(insight.projection?.reachesAt, null);
  assert.equal(ind["monthsToEmpty"], undefined);
  // A autonomia continua a dividir o volume pelo consumo (25 dias), só como informação, sem cor nem alerta
  assert.equal(ind["autonomyDays"]?.value, 25);
  assert.equal(ind["autonomyDays"]?.status, "info");
  assert.deepEqual(
    buildAlerts({ name: "R", type: "pool_capacity", insight, settings }).map((a) => a.message),
    ["R: 25% da capacidade. Acompanhar o nível e priorizar a irrigação."],
  );
});

test("pool_capacity: capacidade padrão é o maior valor da série; tendência positiva não projeta nem estima esvaziamento", () => {
  const insight = buildTypeInsight({ type: "pool_capacity", areaHa: 1, settings: {}, series: series([2000, 8000], "m³") });
  const ind = byKey(insight);
  assert.equal(ind["fillPct"]?.value, 100);
  assert.equal(ind["monthsToEmpty"], undefined);
  assert.equal(insight.projection?.reachesAt, null);
});

test("pool_capacity: levelChangePct é informativo e vem da comparação mensal", () => {
  const insight = buildTypeInsight({
    type: "pool_capacity",
    areaHa: 1,
    settings: { poolCapacityM3: 10000 },
    series: monthlySeriesOf([8000, 6000], "m³"),
  });
  const change = byKey(insight)["levelChangePct"];
  assert.equal(change?.value, -25);
  assert.equal(change?.status, "info");
});

test("monthKey: mês civil em America/Sao_Paulo, não em UTC", () => {
  assert.equal(monthKey(new Date("2026-10-01T01:00:00Z")), "2026-09"); // 22h do dia 30/09 em Minas
  assert.equal(monthKey(new Date("2026-10-27T13:00:00Z")), "2026-10");
});

test("addMonths: vira o ano nos dois sentidos", () => {
  assert.equal(addMonths("2026-10", 3), "2027-01");
  assert.equal(addMonths("2026-03", -7), "2025-08");
});

test("monthlySeries: duas leituras no mesmo mês, a última vence; meses sem leitura não aparecem", () => {
  const points: SeriesPoint[] = [
    { analysisId: "a", at: new Date("2026-08-05T13:00:00Z"), value: 100, unit: "u" },
    { analysisId: "b", at: new Date("2026-08-28T13:00:00Z"), value: 120, unit: "u" },
    { analysisId: "c", at: new Date("2026-10-28T13:00:00Z"), value: 90, unit: "u" },
  ];
  assert.deepEqual(monthlySeries(points), [
    { month: "2026-08", at: "2026-08-28T13:00:00.000Z", value: 120, analysisId: "b" },
    { month: "2026-10", at: "2026-10-28T13:00:00.000Z", value: 90, analysisId: "c" },
  ]);
});

test("compareMonths: com mês anterior traz delta e deltaPct com 1 decimal", () => {
  assert.deepEqual(compareMonths(monthlyOf([15000, 15415, 14900])), {
    current: { month: "2026-05", value: 14900 },
    previous: { month: "2026-04", value: 15415 },
    delta: -515,
    deltaPct: -3.3,
  });
});

test("compareMonths: sem mês anterior deltas são null; sem leituras é null", () => {
  assert.deepEqual(compareMonths(monthlyOf([42])), { current: { month: "2026-03", value: 42 }, previous: null, delta: null, deltaPct: null });
  assert.equal(compareMonths([]), null);
});

test("compareMonths: previous.value = 0 deixa deltaPct null", () => {
  assert.equal(compareMonths(monthlyOf([0, 10]))?.deltaPct, null);
});

test("forecastMonths: ritmo conhecido projeta os 3 meses seguintes a partir da última leitura", () => {
  // 100, 110, 120 (mar, abr, mai) -> jun 130, jul 140, ago 150
  assert.deepEqual(forecastMonths(monthlyOf([100, 110, 120]), "outro", {}), [
    { month: "2026-06", value: 130 },
    { month: "2026-07", value: 140 },
    { month: "2026-08", value: 150 },
  ]);
});

test("forecastMonths: só os três últimos meses lidos contam", () => {
  // a queda de março a maio não puxa a projeção depois que a série volta a subir
  assert.deepEqual(forecastMonths(monthlyOf([300, 200, 100, 110, 120]), "outro", {}).map((p) => p.value), [130, 140, 150]);
});

test("forecastMonths: mês sem leitura fica como lacuna, não como mês consecutivo", () => {
  // 100 em março e 120 em maio (abril sem leitura): 10 por mês de calendário, e não 20 por leitura
  const monthly = monthlyOf([100, 110, 120]).filter((p) => p.month !== "2026-04");
  assert.deepEqual(forecastMonths(monthly, "outro", {}), [
    { month: "2026-06", value: 130 },
    { month: "2026-07", value: 140 },
    { month: "2026-08", value: 150 },
  ]);
});

test("forecastMonths: nunca negativo e [] com menos de 2 meses", () => {
  assert.deepEqual(
    forecastMonths(monthlyOf([30, 10]), "outro", {}).map((p) => p.value),
    [0, 0, 0],
  );
  assert.deepEqual(forecastMonths(monthlyOf([7]), "outro", {}), []);
  assert.deepEqual(forecastMonths([], "outro", {}), []);
});

test("forecastMonths: a contagem de árvores nunca é projetada para cima", () => {
  assert.deepEqual(forecastMonths(monthlyOf([1000, 1010, 1020]), "eucalyptus_count", {}).map((p) => p.value), [1020, 1020, 1020]);
  assert.deepEqual(forecastMonths(monthlyOf([1000, 990, 980]), "eucalyptus_count", {}).map((p) => p.value), [970, 960, 950]);
});

test("eucalyptus_count: treeChangePct nos três status e ausente sem mês anterior", () => {
  const statusFor = (values: readonly number[]): string | undefined =>
    byKey(buildTypeInsight({ type: "eucalyptus_count", areaHa: 10, settings: {}, series: monthlySeriesOf(values, "árvores") }))[
      "treeChangePct"
    ]?.status;
  assert.equal(statusFor([10000, 9900]), "ok"); // −1%
  assert.equal(statusFor([10000, 9700]), "warn"); // −3%
  assert.equal(statusFor([10000, 9400]), undefined); // −6%: a confirmar, fora da série até a próxima leitura
  assert.equal(statusFor([10000]), undefined);
});

test("buildTypeInsight: monthly tem um item por mês lido e forecast 3 meses após o último", () => {
  const insight = buildTypeInsight({ type: "eucalyptus_count", areaHa: 10, settings: {}, series: monthlySeriesOf([1000, 990, 980, 970], "árvores") });
  assert.deepEqual(
    insight.monthly.map((m) => m.month),
    ["2026-03", "2026-04", "2026-05", "2026-06"],
  );
  assert.deepEqual(
    insight.forecast.map((f) => f.month),
    ["2026-07", "2026-08", "2026-09"],
  );
});

const done = (id: string, day: number, value: number, basis?: "measured" | "reference"): DoneAnalysis => ({
  id,
  type: "eucalyptus_count",
  created_at: daysAfter(day),
  result: { summary: { metric: "tree_count", value, unit: "árvores", ...(basis ? { basis } : {}) } },
});

test("seriesByType: referência fica fora da série e é avisada enquanto nenhuma medida vier depois", () => {
  const afterReference = seriesByType([done("a", 0, 15000), done("b", 30, 16670, "reference")]).get("eucalyptus_count");
  assert.deepEqual(afterReference?.series.map((p) => p.analysisId), ["a"]);
  assert.equal(afterReference?.latestReference?.analysisId, "b");

  const afterMeasure = seriesByType([done("b", 30, 16670, "reference"), done("c", 60, 15100, "measured")]).get("eucalyptus_count");
  assert.deepEqual(afterMeasure?.series.map((p) => p.analysisId), ["c"]);
  assert.equal(afterMeasure?.latestReference, null);
});

test("buildTypeInsight: área só com referência não tem leitura mensal nem indicadores, e leva o aviso", () => {
  const only = seriesByType([done("b", 30, 16670, "reference")]).get("eucalyptus_count");
  assert.ok(only);
  const insight = buildTypeInsight({ type: "eucalyptus_count", areaHa: 10, settings: {}, ...only });
  assert.deepEqual(insight.monthly, []);
  assert.deepEqual(insight.indicators, []);
  assert.deepEqual(insight.latestReference, { analysisId: "b", at: daysAfter(30).toISOString(), value: 16670, unit: "árvores" });
});

test("buildAlerts: frase de ação para queda de árvores, nível crítico e esvaziamento", () => {
  // 9 ha: 14783 árvores dão 1643/ha, falhas de 1,5% (ok); só a queda mensal vira alerta
  const talhao = buildTypeInsight({ type: "eucalyptus_count", areaHa: 9, settings: {}, series: monthlySeriesOf([15415, 14783], "árvores") });
  const talhaoAlerts = buildAlerts({ name: "Talhão 7", type: "eucalyptus_count", insight: talhao, settings: {} });
  assert.deepEqual(
    talhaoAlerts.map((a) => a.message),
    ["Talhão 7: perdeu 4,1% das árvores desde mar. Verificar em campo."],
  );

  const settings = { poolCapacityM3: 6000, irrigationM3PerDay: 80 };
  const reservoir = buildTypeInsight({ type: "pool_capacity", areaHa: 1, settings, series: monthlySeriesOf([3000, 960], "m³") });
  const alerts = buildAlerts({ name: "Reservatório Córrego Fundo", type: "pool_capacity", insight: reservoir, settings });
  assert.deepEqual(
    alerts.map((a) => [a.level, a.message]),
    [
      // autonomia em dias (12 dias) não vira alerta; o esvaziamento segue o ritmo das leituras:
      // 960 m³ a 2040 m³ por mês dão 14 dias, ou 0,5 mês: o alerta diz a faixa, e não o número
      ["bad", "Reservatório Córrego Fundo: 16% da capacidade. Reduzir irrigação ou planejar captação."],
      ["bad", "Reservatório Córrego Fundo: pode esvaziar em menos de 1 mês no ritmo atual. Reduzir irrigação ou planejar captação."],
    ],
  );
  // Com uma leitura mensal só, o esvaziamento vem do consumo: 960 / 80 = 12 dias, ou 0,4 mês
  const first = buildTypeInsight({ type: "pool_capacity", areaHa: 1, settings, series: monthlySeriesOf([960], "m³") });
  assert.deepEqual(
    buildAlerts({ name: "Reservatório Córrego Fundo", type: "pool_capacity", insight: first, settings }).map((a) => a.message).at(-1),
    "Reservatório Córrego Fundo: pode esvaziar em menos de 1 mês no consumo configurado. Reduzir irrigação ou planejar captação.",
  );
});

test("buildAlerts: indicador info ou ok não gera alerta", () => {
  const insight = buildTypeInsight({ type: "eucalyptus_count", areaHa: 10, settings: {}, series: monthlySeriesOf([16000, 16100], "árvores") });
  assert.deepEqual(buildAlerts({ name: "Talhão 12", type: "eucalyptus_count", insight, settings: {} }), []);
});

test("compareAlerts: bad antes de warn, ordem original dentro do mesmo nível", () => {
  const alerts: PlotAlert[] = [
    { level: "warn", type: "t", message: "w1" },
    { level: "bad", type: "t", message: "b1" },
    { level: "warn", type: "t", message: "w2" },
    { level: "bad", type: "t", message: "b2" },
  ];
  assert.deepEqual(
    [...alerts].sort(compareAlerts).map((a) => a.message),
    ["b1", "b2", "w1", "w2"],
  );
});

test("tipo desconhecido: só série, latest e tendência", () => {
  const insight = buildTypeInsight({ type: "outro", areaHa: 1, settings: {}, series: monthlySeriesOf([1, 2]) });
  assert.equal(insight.series.length, 2);
  assert.ok(insight.trend);
  assert.equal(insight.projection, null);
  assert.deepEqual(insight.indicators, []);
});

test("seriesByType: cada tipo tem a própria série, e uma referência nova volta a ser avisada depois de uma medida", () => {
  const volume = (id: string, day: number, value: number): DoneAnalysis => ({
    id,
    type: "pool_capacity",
    created_at: daysAfter(day),
    result: { summary: { metric: "volume_m3", value, unit: "m³" } },
  });
  const byType = seriesByType([done("a", 0, 16670, "reference"), volume("v1", 5, 800), done("b", 30, 15100), done("c", 60, 16670, "reference"), volume("v2", 65, 900)]);
  assert.deepEqual(byType.get("eucalyptus_count")?.series.map((p) => p.analysisId), ["b"]);
  assert.equal(byType.get("eucalyptus_count")?.latestReference?.analysisId, "c");
  assert.deepEqual(byType.get("pool_capacity")?.series.map((p) => p.analysisId), ["v1", "v2"]);
  assert.equal(byType.get("pool_capacity")?.latestReference, null);
});

test("forecastMonths: a lacuna de meses atravessa a virada do ano", () => {
  // 100 em novembro de 2026 e 130 em fevereiro de 2027: 10 por mês de calendário
  const monthly: MonthlyPoint[] = [
    { month: "2026-11", at: "2026-11-28T13:00:00.000Z", value: 100, analysisId: "n" },
    { month: "2027-02", at: "2027-02-26T13:00:00.000Z", value: 130, analysisId: "f" },
  ];
  assert.deepEqual(forecastMonths(monthly, "outro", {}), [
    { month: "2027-03", value: 140 },
    { month: "2027-04", value: 150 },
    { month: "2027-05", value: 160 },
  ]);
});

// ---- Verificação de plausibilidade: leitura implausível fica fora da série, com o motivo ----

const suspectIds = (insight: { suspect: readonly { analysisId: string }[] }): string[] => insight.suspect.map((s) => s.analysisId);

test("plausibilidade: volume acima de 110% da capacidade fica fora da série e dos indicadores, com o motivo", () => {
  const insight = buildTypeInsight({
    type: "pool_capacity",
    areaHa: 1,
    settings: { poolCapacityM3: 6000 },
    series: monthlySeriesOf([5000, 4000, 9000], "m³"),
  });
  assert.deepEqual(suspectIds(insight), ["m2"]);
  assert.match(insight.suspect[0]!.reason, /capacidade/);
  assert.equal(insight.latest?.value, 4000);
  assert.equal(insight.monthly.length, 2);
  assert.equal(byKey(insight).fillPct?.value, 66.7);
});

test("plausibilidade: volume até 110% da capacidade é aceito (margem para o erro do algoritmo)", () => {
  const insight = buildTypeInsight({ type: "pool_capacity", areaHa: 1, settings: { poolCapacityM3: 6000 }, series: monthlySeriesOf([6500], "m³") });
  assert.deepEqual(insight.suspect, []);
});

test("plausibilidade: contagem que sobe mais de 5% é suspeita; a leitura seguinte no mesmo nível confirma e é aceita", () => {
  const insight = buildTypeInsight({
    type: "eucalyptus_count",
    areaHa: 1,
    settings: { expectedTreesPerHa: 2000 },
    series: monthlySeriesOf([1000, 1100, 1105], "árvores"),
  });
  assert.deepEqual(suspectIds(insight), ["m1"]);
  assert.match(insight.suspect[0]!.reason, /subiu 10%/);
  assert.deepEqual(insight.comparison?.current, { month: "2026-05", value: 1105 });
  assert.deepEqual(insight.comparison?.previous, { month: "2026-03", value: 1000 });
});

test("plausibilidade: queda de até 5% entra direto na série e gera o alerta do mês", () => {
  const insight = buildTypeInsight({ type: "eucalyptus_count", areaHa: 1, settings: {}, series: monthlySeriesOf([1500, 1440], "árvores") });
  assert.deepEqual(insight.suspect, []);
  assert.equal(insight.pending, null);
  assert.equal(byKey(insight).treeChangePct?.value, -4);
  assert.equal(byKey(insight).treeChangePct?.status, "warn");
});

test("plausibilidade: queda maior que 5% fica a confirmar, fora da série, com alerta de atenção", () => {
  const insight = buildTypeInsight({ type: "eucalyptus_count", areaHa: 1, settings: {}, series: monthlySeriesOf([1500, 1480, 1000], "árvores") });
  assert.deepEqual(insight.suspect, []);
  assert.equal(insight.pending?.analysisId, "m2");
  assert.match(insight.pending!.reason, /caiu 32,4% desde a leitura anterior e espera a próxima imagem/);
  assert.equal(insight.latest?.value, 1480);
  const alerts = buildAlerts({ name: "Talhão 3", type: "eucalyptus_count", insight, settings: {} });
  assert.deepEqual(
    alerts.filter((a) => a.message.includes("confirma")).map((a) => [a.level, a.message]),
    [["warn", "Talhão 3: a contagem caiu 32,4% desde abr. e aguarda confirmação. Enviar nova imagem ou verificar em campo."]],
  );
  assert.equal(alerts.some((a) => a.level === "bad"), false);
});

test("plausibilidade: a leitura seguinte mais perto do nível da queda confirma a perda, com alerta crítico", () => {
  // 1500 -> 1350 (-10%) -> 1360: mais perto de 1350 que de 1500
  const insight = buildTypeInsight({ type: "eucalyptus_count", areaHa: 1, settings: {}, series: monthlySeriesOf([1500, 1350, 1360], "árvores") });
  assert.deepEqual(insight.suspect, []);
  assert.equal(insight.pending, null);
  assert.deepEqual(insight.monthly.map((m) => m.value), [1500, 1350, 1360]);
  assert.deepEqual(insight.confirmedDrop, { fromMonth: "2026-03", dropMonth: "2026-04", pct: -10 });
  const alerts = buildAlerts({ name: "Talhão 3", type: "eucalyptus_count", insight, settings: {} });
  assert.deepEqual(
    alerts.filter((a) => a.level === "bad").map((a) => a.message),
    ["Talhão 3: perdeu 10% das árvores em abr., queda confirmada pela leitura seguinte. Verificar em campo com urgência."],
  );
});

test("plausibilidade: queda contínua fica a confirmar e se confirma na queda seguinte", () => {
  const insight = buildTypeInsight({ type: "eucalyptus_count", areaHa: 1, settings: {}, series: monthlySeriesOf([1500, 0, 0], "árvores") });
  assert.deepEqual(insight.suspect, []);
  assert.deepEqual(insight.monthly.map((m) => m.value), [1500, 0, 0]);
  assert.equal(insight.confirmedDrop?.pct, -100);
});

test("plausibilidade: contagem acima de 120% do plantio planejado é suspeita", () => {
  // 1 ha × 1667 árvores/ha × 1,2 = 2000,4
  const insight = buildTypeInsight({ type: "eucalyptus_count", areaHa: 1, settings: {}, series: monthlySeriesOf([2100], "árvores") });
  assert.deepEqual(suspectIds(insight), ["m0"]);
  assert.match(insight.suspect[0]!.reason, /plantio planejado/);
  assert.deepEqual(insight.monthly, []);
  assert.deepEqual(insight.indicators, []);
});

test("plausibilidade: valor negativo é suspeito em qualquer tipo, inclusive desconhecido", () => {
  const insight = buildTypeInsight({ type: "green_fraction", areaHa: 1, settings: {}, series: monthlySeriesOf([-1, 0.5], "fração") });
  assert.deepEqual(suspectIds(insight), ["m0"]);
  assert.equal(insight.latest?.value, 0.5);
});

test("imageTakenAt: a data da imagem cai no mês dela, ao meio-dia de Brasília; data futura é recusada", () => {
  const now = new Date("2026-12-04T15:00:00Z");
  const april = imageTakenAt("2026-04-30", now);
  assert.ok(april);
  assert.equal(monthKey(april), "2026-04");
  assert.equal(monthKey(imageTakenAt("2026-12-04", now)!), "2026-12");
  assert.equal(imageTakenAt("2026-12-05", now), null);
});

test("plausibilidade: a leitura seguinte de volta ao nível anterior desmente a queda, e ela mesma entra na série", () => {
  const insight = buildTypeInsight({
    type: "eucalyptus_count",
    areaHa: 1,
    settings: { expectedTreesPerHa: 1550 },
    series: monthlySeriesOf([1500, 1050, 1495, 1502], "árvores"),
  });
  assert.deepEqual(suspectIds(insight), ["m1"]);
  assert.match(insight.suspect[0]!.reason, /caiu 30% e a leitura seguinte voltou ao nível anterior/);
  // a leitura correta depois da subcontagem não fica retida: ela se compara com o nível de antes da queda
  assert.deepEqual(insight.monthly.map((m) => m.value), [1500, 1495, 1502]);
  assert.equal(byKey(insight).treeChangePct?.status, "ok");
  assert.equal(insight.confirmedDrop, null);
  assert.deepEqual(buildAlerts({ name: "Talhão 3", type: "eucalyptus_count", insight, settings: {} }), []);
});

test("plausibilidade: queda que persiste se confirma, e a subida depois dela continua suspeita", () => {
  const insight = buildTypeInsight({
    type: "eucalyptus_count",
    areaHa: 1,
    settings: { expectedTreesPerHa: 2000 },
    series: monthlySeriesOf([1500, 1050, 1060, 1300], "árvores"),
  });
  assert.deepEqual(suspectIds(insight), ["m3"]);
  assert.deepEqual(insight.monthly.map((m) => m.value), [1500, 1050, 1060]);
});

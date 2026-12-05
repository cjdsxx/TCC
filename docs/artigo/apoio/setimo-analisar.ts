/**
 * Contas dos experimentos do sétimo ciclo (pré-registro: preregistro-setimo-ciclo.md), com as funções da
 * plataforma (apps/api/src/insights.ts e weather.ts) e, para comparar, as do sexto ciclo
 * (insights-sexto-ciclo.ts, cópia do commit 70bccb2).
 *
 * Entradas: desfalque2-verdade.json, secagem2-verdade.json e os registros de setimo-rodar.py da data dada.
 * Uso, a partir de apps/api:   npx tsx ../../docs/artigo/apoio/setimo-analisar.ts AAAA-MM-DD
 * Grava setimo-resultado-AAAA-MM-DD.txt e setimo-numeros-AAAA-MM-DD.json.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import * as atual from "../../../apps/api/src/insights.js";
import { buildWeather, type DailyRain } from "../../../apps/api/src/weather.js";
import * as sexto from "./insights-sexto-ciclo.js";

const pasta = fileURLToPath(new URL(".", import.meta.url));
const data = process.argv[2];
if (!data) throw new Error("informe a data dos registros: AAAA-MM-DD");
const ler = <T,>(nome: string): T => JSON.parse(readFileSync(pasta + nome, "utf-8")) as T;

// ---------------------------------------------------------------- utilidades

/** Gerador pseudoaleatório mulberry32: a mesma semente dá as mesmas réplicas. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function normal(rand: () => number): number {
  const u = Math.max(rand(), 1e-12);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
}
const mediana = (xs: readonly number[]): number => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};
/** Intervalo de 95% de Wilson para k sucessos em n. */
function wilson(k: number, n: number): [number, number] {
  if (n === 0) return [Number.NaN, Number.NaN];
  const z = 1.96;
  const p = k / n;
  const den = 1 + (z * z) / n;
  const centro = (p + (z * z) / (2 * n)) / den;
  const meia = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / den;
  return [Math.max(0, centro - meia), Math.min(1, centro + meia)];
}
/** Intervalo de 95% da mediana por bootstrap (2.000 reamostragens, semente fixa). */
function bootstrapMediana(xs: readonly number[]): [number, number] {
  if (xs.length === 0) return [Number.NaN, Number.NaN];
  const rand = mulberry32(2026);
  const meds: number[] = [];
  for (let b = 0; b < 2000; b++) meds.push(mediana(xs.map(() => xs[Math.floor(rand() * xs.length)]!)));
  meds.sort((a, b) => a - b);
  return [meds[49]!, meds[1949]!];
}
const br = (x: number, casas = 1): string => x.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });
const pct = (k: number, n: number): string => {
  const [lo, hi] = wilson(k, n);
  return `${k}/${n} (${br((100 * k) / Math.max(n, 1), 0)}%; IC95% ${br(100 * lo, 0)}–${br(100 * hi, 0)}%)`;
};
const linhas: string[] = [];
const escrever = (texto = ""): void => {
  linhas.push(texto);
  console.log(texto);
};
const numeros: Record<string, unknown> = {};

const MESES = ["2026-04", "2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11"] as const;
const DIA_MS = 86_400_000;
const DIAS_POR_MES = 30.44;
const noMeioDia = (dia: string): Date => new Date(`${dia}T12:00:00-03:00`);
const ponto = (dia: string, valor: number, i: number, unidade: string): atual.SeriesPoint => ({ analysisId: `m${i}`, at: noMeioDia(dia), value: valor, unit: unidade });

/** Alertas de queda de árvores (variação, a confirmar e confirmada), sem os de falhas de plantio. */
const alertasDeQueda = (alertas: readonly { level: string; message: string }[]): { level: string; message: string }[] =>
  alertas.filter((a) => /perdeu|caiu/.test(a.message));

// ---------------------------------------------------------------- dados

interface VerdadeTalhao { cenario: string; semente: number; mes: string; covas: number; vivas: number; perdaNoMes: number }
interface RegistroTalhao extends VerdadeTalhao {
  status: string; valorLido: number | null; basis: string | null; msServidor: number | null;
  alertas: { nivel: string; texto: string }[]; aConfirmar: unknown; quedaConfirmada: unknown; barradas: number;
  indicadores: Record<string, { valor: number; situacao: string }>;
}
interface LeituraVerdade { dia: string; volume: number; arquivo: string; esvaziaEm: string | null; diasAteEsvaziar: number | null }
interface Reservatorio { nome: string; semente: number; c0: number; leituras: LeituraVerdade[]; diario: { dia: string; volume: number; chuvaMm: number; entrada: number }[] }
interface RegistroReservatorio extends LeituraVerdade { reservatorio: string; status: string; valorLido: number | null; msServidor: number | null; conferenciaApi?: boolean; c0?: number; esvaziaEm: string | null }

const verdadeTalhoes = ler<VerdadeTalhao[]>("desfalque2-verdade.json");
const registrosTalhoes = ler<{ commit: string; registros: RegistroTalhao[] }>(`setimo-talhoes-${data}.json`);
const verdadeRes = ler<{ capacidade: number; reservatorios: Reservatorio[] }>("secagem2-verdade.json");
const registrosRes = ler<{ commit: string; registros: RegistroReservatorio[] }>(`setimo-reservatorios-${data}.json`);
const CAPACIDADE = verdadeRes.capacidade;
const AREA_HA = 1.44;

escrever(`EXPERIMENTOS DO SÉTIMO CICLO (registros de ${data}; commit dos envios ${registrosTalhoes.commit} e ${registrosRes.commit})`);

const chaveTalhao = (v: { cenario: string; semente: number }): string => `${v.cenario}-${v.semente}`;
const talhoes = [...new Set(verdadeTalhoes.map(chaveTalhao))].map((k) => verdadeTalhoes.filter((v) => chaveTalhao(v) === k));

// ---------------------------------------------------------------- E1: regras sem o algoritmo

/** Alerta de queda (e o nível) em cada mês, com a série vista até aquele mês, pela regra deste ciclo. */
function quedaMesAMes(valores: readonly number[]): ({ nivel: "warn" | "bad" } | null)[] {
  return valores.map((_, i) => {
    const series = valores.slice(0, i + 1).map((v, j) => ponto(`${MESES[j]}-15`, v, j, "árvores"));
    const insight = atual.buildTypeInsight({ type: "eucalyptus_count", areaHa: AREA_HA, settings: {}, series });
    const quedas = alertasDeQueda(atual.buildAlerts({ name: "T", type: "eucalyptus_count", insight, settings: {} }));
    if (quedas.length === 0) return null;
    return { nivel: quedas.some((a) => a.level === "bad") ? "bad" : "warn" };
  });
}

escrever("\nE1. REGRAS DA PLATAFORMA SOBRE A CONTAGEM VERDADEIRA E COM RUÍDO CONHECIDO (10 talhões; 2.000 réplicas por talhão e σ)");
const SIGMAS = [0, 0.005, 0.01, 0.02, 0.03, 0.05] as const;
const e1: Record<string, unknown>[] = [];
for (const sigma of SIGMAS) {
  const rand = mulberry32(7);
  const conta = { falso: 0, semPerda: 0, d2: 0, n2: 0, d5: 0, n5: 0, d10: 0, n10: 0, crit10Seguinte: 0, gradualComAlerta: 0, gradualSeries: 0 };
  const replicas = sigma === 0 ? 1 : 2000;
  for (let r = 0; r < replicas; r++) {
    for (const t of talhoes) {
      const valores = t.map((v) => Math.round(v.vivas * (1 + sigma * normal(rand))));
      const quedas = quedaMesAMes(valores);
      if (t[0]!.cenario === "gradual") {
        conta.gradualSeries++;
        if (quedas.some((q) => q !== null)) conta.gradualComAlerta++;
        continue;
      }
      t.forEach((v, i) => {
        if (i === 0) return;
        const alerta = quedas[i] !== null;
        if (v.perdaNoMes === 0) {
          conta.semPerda++;
          if (alerta) conta.falso++;
        } else if (v.perdaNoMes === 0.02) {
          conta.n2++;
          if (alerta) conta.d2++;
        } else if (v.perdaNoMes === 0.05) {
          conta.n5++;
          if (alerta) conta.d5++;
        } else {
          conta.n10++;
          if (alerta) conta.d10++;
          if (quedas[i + 1]?.nivel === "bad") conta.crit10Seguinte++;
        }
      });
    }
  }
  e1.push({ sigma, ...conta });
  escrever(
    `σ = ${br(sigma * 100, 1)}%: alarme falso ${pct(conta.falso, conta.semPerda)}; detecção da perda de 2% ${pct(conta.d2, conta.n2)}, de 5% ${pct(conta.d5, conta.n5)}, ` +
      `de 10% ${pct(conta.d10, conta.n10)} (crítico confirmado no mês seguinte em ${pct(conta.crit10Seguinte, conta.n10)}); gradual com algum alerta de queda: ${pct(conta.gradualComAlerta, conta.gradualSeries)}`,
  );
}
numeros.e1 = e1;
// Mês em que o indicador de falhas passa de 10% na perda gradual, com a contagem verdadeira
const mesesFalha = talhoes
  .filter((t) => t[0]!.cenario === "gradual")
  .map((t) => t.findIndex((_, i) => {
    const series = t.slice(0, i + 1).map((v, j) => ponto(`${MESES[j]}-15`, v.vivas, j, "árvores"));
    const ind = atual.buildTypeInsight({ type: "eucalyptus_count", areaHa: AREA_HA, settings: {}, series }).indicators.find((x) => x.key === "plantingGapPct");
    return ind !== undefined && ind.status !== "ok";
  }));
escrever(`perda gradual, contagem verdadeira: indicador de falhas passa de 10% em ${mesesFalha.map((i) => (i >= 0 ? MESES[i] : "nunca")).join(", ")}`);
numeros.e1MesFalhaGradual = mesesFalha.map((i) => (i >= 0 ? MESES[i] : null));

// ---------------------------------------------------------------- E2: algoritmo real

escrever("\nE2. TALHÕES COM O ALGORITMO REAL (perdas espalhadas e graduais)");
const porTalhao = new Map<string, RegistroTalhao[]>();
for (const r of registrosTalhoes.registros) porTalhao.set(chaveTalhao(r), [...(porTalhao.get(chaveTalhao(r)) ?? []), r]);
const e2 = { falso: 0, semPerda: 0, d2: 0, n2: 0, d5: 0, n5: 0, d10: 0, n10: 0, crit10Seguinte: 0, gradualComAlerta: 0, gradualSeries: 0, barradas: 0 };
const errosContagem: number[] = [];
const mesFalhaAlgoritmo: (string | null)[] = [];
for (const regs of porTalhao.values()) {
  regs.forEach((r) => {
    if (r.valorLido !== null && r.basis === "measured") errosContagem.push(((r.valorLido - r.vivas) / r.vivas) * 100);
  });
  const quedas = regs.map((r) => alertasDeQueda(r.alertas.map((a) => ({ level: a.nivel, message: a.texto }))));
  e2.barradas = Math.max(e2.barradas, 0) + regs[regs.length - 1]!.barradas;
  if (regs[0]!.cenario === "gradual") {
    e2.gradualSeries++;
    if (quedas.some((q) => q.length > 0)) e2.gradualComAlerta++;
    const i = regs.findIndex((r) => ["warn", "bad"].includes(r.indicadores["plantingGapPct"]?.situacao ?? "ok"));
    mesFalhaAlgoritmo.push(i >= 0 ? regs[i]!.mes : null);
    continue;
  }
  regs.forEach((r, i) => {
    if (i === 0) return;
    const alerta = quedas[i]!.length > 0;
    if (r.perdaNoMes === 0) {
      e2.semPerda++;
      if (alerta) e2.falso++;
    } else if (r.perdaNoMes === 0.02) {
      e2.n2++;
      if (alerta) e2.d2++;
    } else if (r.perdaNoMes === 0.05) {
      e2.n5++;
      if (alerta) e2.d5++;
    } else {
      e2.n10++;
      if (alerta) e2.d10++;
      if (quedas[i + 1]?.some((a) => a.level === "bad")) e2.crit10Seguinte++;
    }
  });
}
escrever(
  `espalhada: alarme falso ${pct(e2.falso, e2.semPerda)}; alerta no mês da perda de 2% ${pct(e2.d2, e2.n2)}, de 5% ${pct(e2.d5, e2.n5)}, de 10% ${pct(e2.d10, e2.n10)}; ` +
    `crítico confirmado no mês seguinte à de 10%: ${pct(e2.crit10Seguinte, e2.n10)}`,
);
escrever(`gradual: séries com algum alerta de queda ${pct(e2.gradualComAlerta, e2.gradualSeries)}; mês em que o alerta de falhas aparece: ${mesFalhaAlgoritmo.join(", ")}`);
const absErro = errosContagem.map(Math.abs);
escrever(`erro da contagem do algoritmo nas ${errosContagem.length} leituras: mediana ${br(mediana(errosContagem))}%, absoluto mediano ${br(mediana(absErro))}%, máximo absoluto ${br(Math.max(...absErro))}%`);
escrever(`leituras barradas ao fim das séries: ${e2.barradas}`);
numeros.e2 = { ...e2, erroMedianoPct: mediana(errosContagem), erroAbsMaxPct: Math.max(...absErro), mesFalhaAlgoritmo };

// ---------------------------------------------------------------- E3: data de esvaziamento

escrever("\nE3. RESERVATÓRIOS: DATA DE ESVAZIAMENTO E SITUAÇÃO NUM MUNDO QUE O MÉTODO NÃO CONHECE");
type Classe = "ok" | "warn" | "bad";
const classeDeDias = (dias: number | null): Classe => (dias === null ? "ok" : dias / DIAS_POR_MES >= 3 ? "ok" : dias / DIAS_POR_MES >= 1 ? "warn" : "bad");
interface Previsao { dias: number | null; classe: Classe }
interface Metodo { nome: string; prever: (series: atual.SeriesPoint[], res: Reservatorio) => Previsao }
const previsaoDe = (insight: { projection: { reachesAt: string | null } | null; indicators: readonly { key: string; status: string }[] }, ultima: Date): Previsao => {
  const chega = insight.projection?.reachesAt;
  const dias = chega ? (new Date(chega).getTime() - ultima.getTime()) / DIA_MS : null;
  const ind = insight.indicators.find((i) => i.key === "monthsToEmpty");
  return { dias, classe: (ind?.status as Classe | undefined) ?? "ok" };
};
const config = { poolCapacityM3: CAPACIDADE };
const metodos: Metodo[] = [
  ...[-0.25, -0.1, 0, 0.1, 0.25].map((delta) => ({
    nome: `consumo configurado ${delta === 0 ? "certo" : `${delta > 0 ? "+" : ""}${br(delta * 100, 0)}%`}`,
    prever: (series: atual.SeriesPoint[], res: Reservatorio): Previsao =>
      previsaoDe(atual.buildTypeInsight({ type: "pool_capacity", areaHa: 1, settings: { ...config, irrigationM3PerDay: res.c0 * (1 + delta) }, series }), series.at(-1)!.at),
  })),
  { nome: "três últimos meses (sétimo ciclo)", prever: (series) => previsaoDe(atual.buildTypeInsight({ type: "pool_capacity", areaHa: 1, settings: config, series }), series.at(-1)!.at) },
  { nome: "reta de todas as análises (sexto ciclo)", prever: (series) => previsaoDe(sexto.buildTypeInsight({ type: "pool_capacity", areaHa: 1, settings: config, series }), series.at(-1)!.at) },
];
const porRes = new Map<string, RegistroReservatorio[]>();
for (const r of registrosRes.registros.filter((x) => !x.conferenciaApi)) porRes.set(r.reservatorio, [...(porRes.get(r.reservatorio) ?? []), r]);

interface Caso { res: Reservatorio; j: number; series: atual.SeriesPoint[]; verdadeDias: number | null }
/** Um caso por leitura aceita, de maio em diante: a série até ela, lida pelo algoritmo ou verdadeira. */
function casos(fonte: "algoritmo" | "perfeito"): { casos: Caso[]; recusadas: number } {
  const lista: Caso[] = [];
  let recusadas = 0;
  for (const res of verdadeRes.reservatorios) {
    const regs = porRes.get(res.nome) ?? [];
    const pontos: atual.SeriesPoint[] = [];
    res.leituras.forEach((l, j) => {
      const reg = regs.find((x) => x.dia === l.dia);
      const valor = fonte === "perfeito" ? (l.volume > 0 ? l.volume : null) : reg?.status === "done" ? reg.valorLido : null;
      if (valor === null) {
        if (j > 0) recusadas++;
        return;
      }
      pontos.push(ponto(l.dia, valor, j, "m³"));
      if (j > 0 && pontos.length >= 2) lista.push({ res, j, series: [...pontos], verdadeDias: l.diasAteEsvaziar });
    });
  }
  return { casos: lista, recusadas };
}
const e3: Record<string, unknown> = {};
for (const fonte of ["algoritmo", "perfeito"] as const) {
  const { casos: lista, recusadas } = casos(fonte);
  escrever(`\n[volume ${fonte === "algoritmo" ? "lido pelo algoritmo" : "verdadeiro (algoritmo perfeito)"}] ${lista.length} previsões, de maio a novembro; meses sem leitura (lâmina não identificada ou reservatório vazio): ${recusadas}`);
  const porMetodo: Record<string, unknown> = {};
  for (const m of metodos) {
    const erros: number[] = [];
    let semPrevisao = 0;
    let previuSemVerdade = 0;
    const matriz: Record<Classe, Record<Classe, number>> = { ok: { ok: 0, warn: 0, bad: 0 }, warn: { ok: 0, warn: 0, bad: 0 }, bad: { ok: 0, warn: 0, bad: 0 } };
    for (const c of lista) {
      const p = m.prever(c.series, c.res);
      if (c.verdadeDias !== null && p.dias !== null) erros.push(Math.abs(p.dias - c.verdadeDias));
      else if (c.verdadeDias !== null) semPrevisao++;
      else if (p.dias !== null) previuSemVerdade++;
      matriz[classeDeDias(c.verdadeDias)][p.classe]++;
    }
    const certos = matriz.ok.ok + matriz.warn.warn + matriz.bad.bad;
    const [lo, hi] = bootstrapMediana(erros);
    escrever(
      `  ${m.nome}: erro da data em ${erros.length} previsões: mediana ${br(erros.length ? mediana(erros) : Number.NaN, 0)} dias (IC95% ${br(lo, 0)}–${br(hi, 0)}), máximo ${br(erros.length ? Math.max(...erros) : Number.NaN, 0)}; ` +
        `esvazia sem previsão: ${semPrevisao}; previu esvaziamento que não houve até 2027-12-31: ${previuSemVerdade}; situação certa ${pct(certos, lista.length)}`,
    );
    escrever(
      `    matriz (verdade → mostrado): em dia ${matriz.ok.ok}/${matriz.ok.warn}/${matriz.ok.bad}; atenção ${matriz.warn.ok}/${matriz.warn.warn}/${matriz.warn.bad}; crítico ${matriz.bad.ok}/${matriz.bad.warn}/${matriz.bad.bad} ` +
        `(colunas: em dia/atenção/crítico); crítico mostrado em dia: ${matriz.bad.ok}`,
    );
    porMetodo[m.nome] = { n: erros.length, mediana: erros.length ? mediana(erros) : null, ic: [lo, hi], max: erros.length ? Math.max(...erros) : null, semPrevisao, previuSemVerdade, matriz, certos, total: lista.length };
  }
  e3[fonte] = { recusadas, porMetodo };
}
numeros.e3 = e3;
// Conferência pela API: a data da área com o consumo certo, com todas as leituras, contra a conta local
let iguais = 0;
let conferidas = 0;
for (const c of registrosRes.registros.filter((x) => x.conferenciaApi)) {
  const res = verdadeRes.reservatorios.find((x) => x.nome === c.reservatorio)!;
  const regs = (porRes.get(res.nome) ?? []).filter((x) => x.status === "done" && x.valorLido !== null);
  const series = regs.map((x, j) => ponto(x.dia, x.valorLido!, j, "m³"));
  if (series.length === 0) continue;
  const local = atual.buildTypeInsight({ type: "pool_capacity", areaHa: 1, settings: { ...config, irrigationM3PerDay: c.c0 }, series }).projection?.reachesAt ?? null;
  conferidas++;
  if (local !== null && c.esvaziaEm !== null && Math.abs(new Date(local).getTime() - new Date(c.esvaziaEm).getTime()) < 60_000) iguais++;
}
escrever(`conferência pela API (consumo certo, todas as leituras): ${iguais} de ${conferidas} reservatórios com a mesma data da conta local`);
numeros.e3ConferenciaApi = { iguais, conferidas };

// ---------------------------------------------------------------- E4: projeção dos três meses

escrever("\nE4. PROJEÇÃO DOS TRÊS MESES: ERRO ABSOLUTO MEDIANO");
const volumeNoDia = (res: Reservatorio, dia: string): number => res.diario.find((d) => d.dia === dia)!.volume;
const diaDoMes = (mes0: string, k: number): string => `${atual.addMonths(mes0.slice(0, 7), k)}-15`;
const e4: Record<string, unknown> = {};
{
  const { casos: lista } = casos("algoritmo");
  const erros: Record<string, number[][]> = { "três últimos meses": [[], [], []], "consumo certo": [[], [], []], "reta de todas (sexto ciclo)": [[], [], []] };
  for (const c of lista) {
    const monthly = atual.monthlySeries(c.series);
    const dia = c.res.leituras[c.j]!.dia;
    const prev = {
      "três últimos meses": atual.forecastMonths(monthly, "pool_capacity", config),
      "consumo certo": atual.forecastMonths(monthly, "pool_capacity", { ...config, irrigationM3PerDay: c.res.c0 }),
      "reta de todas (sexto ciclo)": sexto.forecastMonths(monthly),
    };
    for (const [nome, f] of Object.entries(prev)) {
      f.forEach((p, k) => erros[nome]![k]!.push((Math.abs(p.value - volumeNoDia(c.res, diaDoMes(dia, k + 1))) / CAPACIDADE) * 100));
    }
  }
  for (const [nome, porK] of Object.entries(erros)) {
    escrever(`  reservatórios, ${nome}: k = 1, 2, 3 meses: ${porK.map((xs) => `${br(mediana(xs))}% da capacidade (n = ${xs.length})`).join("; ")}`);
  }
  e4.reservatorios = Object.fromEntries(Object.entries(erros).map(([k, v]) => [k, v.map((xs) => ({ mediana: mediana(xs), n: xs.length }))]));
}
{
  const erros: Record<string, number[][]> = { "três últimos meses": [[], [], []], "reta de todas (sexto ciclo)": [[], [], []] };
  for (const regs of porTalhao.values()) {
    const validos = regs.filter((r) => r.valorLido !== null && r.basis === "measured");
    validos.forEach((r, j) => {
      if (j === 0) return;
      const series = validos.slice(0, j + 1).map((x, i) => ponto(`${x.mes}-15`, x.valorLido!, i, "árvores"));
      const insight = atual.buildTypeInsight({ type: "eucalyptus_count", areaHa: AREA_HA, settings: {}, series });
      const prev = { "três últimos meses": insight.forecast, "reta de todas (sexto ciclo)": sexto.forecastMonths(atual.monthlySeries(series)) };
      for (const [nome, f] of Object.entries(prev)) {
        f.forEach((p, k) => {
          const alvo = regs.find((x) => x.mes === atual.addMonths(r.mes, k + 1));
          if (alvo) erros[nome]![k]!.push((Math.abs(p.value - alvo.vivas) / alvo.vivas) * 100);
        });
      }
    });
  }
  for (const [nome, porK] of Object.entries(erros)) {
    escrever(`  talhões, ${nome}: k = 1, 2, 3 meses: ${porK.map((xs) => `${br(mediana(xs))}% (n = ${xs.length})`).join("; ")}`);
  }
  e4.talhoes = Object.fromEntries(Object.entries(erros).map(([k, v]) => [k, v.map((xs) => ({ mediana: mediana(xs), n: xs.length }))]));
}
numeros.e4 = e4;

// ---------------------------------------------------------------- E5: erros injetados

escrever("\nE5. VERIFICAÇÃO DE PLAUSIBILIDADE COM ERROS INJETADOS NAS LEITURAS DO ALGORITMO");
type Regras = { screenReadings: (input: atual.TypeInsightInput) => { suspect: readonly { analysisId: string }[]; pending?: { analysisId: string } | null } };
const seriesTalhoes = [...porTalhao.values()].map((regs) =>
  regs.filter((r) => r.valorLido !== null && r.basis === "measured").map((r, i) => ponto(`${r.mes}-15`, r.valorLido!, i, "árvores")),
);
const seriesRes = [...porRes.values()].map((regs) => regs.filter((r) => r.status === "done" && r.valorLido !== null).map((r, i) => ponto(r.dia, r.valorLido!, i, "m³")));
interface Injecao { nome: string; f: (v: number) => number; erro: boolean; persiste: boolean }
const INJECOES: Record<string, Injecao[]> = {
  eucalyptus_count: [
    { nome: "contagem dobrada", f: (v) => v * 2, erro: true, persiste: false },
    { nome: "contagem 20% maior", f: (v) => v * 1.2, erro: true, persiste: false },
    { nome: "contagem 10% maior", f: (v) => v * 1.1, erro: true, persiste: false },
    { nome: "contagem 4% maior", f: (v) => v * 1.04, erro: true, persiste: false },
    { nome: "subcontagem de 30% num mês", f: (v) => v * 0.7, erro: true, persiste: false },
    { nome: "valor negativo", f: (v) => -v, erro: true, persiste: false },
    { nome: "controle: perda verdadeira de 5%", f: (v) => v * 0.95, erro: false, persiste: true },
    { nome: "controle: perda verdadeira de 10%", f: (v) => v * 0.9, erro: false, persiste: true },
    { nome: "controle: perda verdadeira de 30%", f: (v) => v * 0.7, erro: false, persiste: true },
  ],
  pool_capacity: [
    { nome: "unidade trocada (×1.000, litros)", f: (v) => v * 1000, erro: true, persiste: false },
    { nome: "volume 50% maior", f: (v) => v * 1.5, erro: true, persiste: false },
    { nome: "valor negativo", f: (v) => -v, erro: true, persiste: false },
    { nome: "controle: queda verdadeira de 50%", f: (v) => v * 0.5, erro: false, persiste: true },
    { nome: "controle: reservatório vazio", f: () => 0, erro: false, persiste: true },
  ],
};
const e5: Record<string, unknown> = {};
const casosE5: { tipo: string; rotulo: string; settings: atual.PlotSettings; series: atual.SeriesPoint[][] }[] = [
  { tipo: "eucalyptus_count", rotulo: "talhão", settings: {}, series: seriesTalhoes },
  { tipo: "pool_capacity", rotulo: "reservatório com capacidade", settings: config, series: seriesRes },
  { tipo: "pool_capacity", rotulo: "reservatório sem capacidade", settings: {}, series: seriesRes },
];
for (const caso of casosE5) {
  escrever(`[${caso.rotulo}] ${caso.series.length} séries, ${caso.series.reduce((n, s) => n + s.length, 0)} leituras`);
  for (const inj of INJECOES[caso.tipo]!) {
    for (const [regra, mod] of [["sétimo", atual], ["sexto", sexto]] as const) {
      let barrada = 0;
      let aConfirmar = 0;
      let aceita = 0;
      let retidas = 0;
      let criticosNoMes = 0;
      let elegiveis = 0;
      for (const s of caso.series) {
        const basais = new Set((mod as Regras).screenReadings({ type: caso.tipo, areaHa: AREA_HA, settings: caso.settings, series: s }).suspect.map((x) => x.analysisId));
        s.forEach((p, i) => {
          if (basais.has(p.analysisId)) return;
          elegiveis++;
          const injetada = s.map((q, j) => (j === i || (inj.persiste && j > i) ? { ...q, value: inj.f(q.value) } : q));
          const tela = (mod as Regras).screenReadings({ type: caso.tipo, areaHa: AREA_HA, settings: caso.settings, series: injetada });
          const barradas = new Set(tela.suspect.map((x) => x.analysisId));
          if (barradas.has(p.analysisId)) barrada++;
          else if (tela.pending?.analysisId === p.analysisId) aConfirmar++;
          else aceita++;
          // A leitura correta seguinte ficou retida (barrada) por causa da injetada?
          const seguinte = s[i + 1];
          if (!inj.persiste && seguinte && !basais.has(seguinte.analysisId) && barradas.has(seguinte.analysisId)) retidas++;
          // Alerta crítico no mês da injeção, com a série vista até ele (só a regra deste ciclo tem buildAlerts com quedas a confirmar)
          if (caso.tipo === "eucalyptus_count") {
            const ate = injetada.slice(0, i + 1);
            const insight = mod.buildTypeInsight({ type: caso.tipo, areaHa: AREA_HA, settings: caso.settings, series: ate });
            const alertas = mod.buildAlerts({ name: "T", type: caso.tipo, insight: insight as never, settings: caso.settings });
            if (alertasDeQueda(alertas).some((a) => a.level === "bad")) criticosNoMes++;
          }
        });
      }
      const certo = inj.erro ? barrada : aceita + aConfirmar;
      escrever(
        `  ${inj.nome} [regra do ${regra} ciclo]: barrada ${barrada}, a confirmar ${aConfirmar}, aceita ${aceita} de ${elegiveis}; ` +
          `${inj.erro ? "erro barrado" : "verdadeira não barrada"} ${pct(certo, elegiveis)}; leituras corretas seguintes retidas: ${retidas}` +
          (caso.tipo === "eucalyptus_count" ? `; alerta crítico de queda no mês: ${criticosNoMes}` : ""),
      );
      e5[`${caso.rotulo} | ${inj.nome} | ${regra}`] = { barrada, aConfirmar, aceita, elegiveis, retidas, criticosNoMes };
    }
  }
}
numeros.e5 = e5;

// ---------------------------------------------------------------- razão entre recarga e chuva

escrever("\nRAZÃO ENTRE RECARGA E CHUVA (m³ por mm), com as leituras do algoritmo e a chuva simulada");
const razoes: { res: string; verdade: number | null; sem: number | null; com: number | null }[] = [];
for (const [i, res] of verdadeRes.reservatorios.entries()) {
  const series = seriesRes[i] ?? [];
  const daily: DailyRain[] = res.diario.filter((d) => d.dia <= "2026-11-15").map((d) => ({ date: d.dia, precipitationMm: d.chuvaMm, forecast: false }));
  const sem = buildWeather(daily, "2026-11-15", atual.refillEvents(series)).m3PerMm;
  const com = buildWeather(daily, "2026-11-15", atual.refillEvents(series, res.c0)).m3PerMm;
  // Verdade: entrada simulada sobre a chuva, nos mesmos intervalos em que a plataforma viu recarga com chuva
  const eventos = buildWeather(daily, "2026-11-15", atual.refillEvents(series, res.c0)).events.filter((e) => e.rainMm > 0);
  let entrada = 0;
  let chuva = 0;
  for (const e of eventos) {
    for (const d of res.diario) {
      if (d.dia > e.from.slice(0, 10) && d.dia <= e.to.slice(0, 10)) {
        entrada += d.entrada;
        chuva += d.chuvaMm;
      }
    }
  }
  razoes.push({ res: res.nome, verdade: chuva > 0 ? entrada / chuva : null, sem, com });
}
const comBase = razoes.filter((r) => r.verdade !== null && r.sem !== null && r.com !== null);
escrever(`reservatórios com recarga e chuva entre leituras: ${comBase.length} de ${razoes.length}`);
for (const r of comBase) escrever(`  ${r.res}: verdadeira ${br(r.verdade!)}; sem o consumo ${br(r.sem!)}; com o consumo ${br(r.com!)}`);
if (comBase.length) {
  const errSem = comBase.map((r) => (Math.abs(r.sem! - r.verdade!) / r.verdade!) * 100);
  const errCom = comBase.map((r) => (Math.abs(r.com! - r.verdade!) / r.verdade!) * 100);
  escrever(`erro relativo mediano: sem o consumo ${br(mediana(errSem))}%, com o consumo ${br(mediana(errCom))}%`);
  numeros.razao = { n: comBase.length, erroSemPct: mediana(errSem), erroComPct: mediana(errCom), razoes };
}

// ---------------------------------------------------------------- latência

escrever("\nLATÊNCIA NO SERVIDOR (pedido -> conclusão)");
for (const [rotulo, regs] of [["contagem (talhão, 0,3 m)", registrosTalhoes.registros], ["volume (reservatório, 0,3 m)", registrosRes.registros.filter((r) => !r.conferenciaApi)]] as const) {
  const t = (regs as { msServidor: number | null }[]).map((r) => r.msServidor).filter((x): x is number => x !== null);
  escrever(`  ${rotulo}: n = ${t.length}; mediana ${br(mediana(t) / 1000, 2)} s; máximo ${br(Math.max(...t) / 1000, 2)} s`);
  numeros[`latencia ${rotulo}`] = { n: t.length, medianaMs: mediana(t), maxMs: Math.max(...t) };
}

writeFileSync(`${pasta}setimo-resultado-${data}.txt`, linhas.join("\n") + "\n", "utf-8");
writeFileSync(`${pasta}setimo-numeros-${data}.json`, JSON.stringify(numeros, null, 1), "utf-8");

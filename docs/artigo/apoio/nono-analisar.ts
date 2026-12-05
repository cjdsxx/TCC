/**
 * Contas do nono ciclo, todas fora do plano de análise gravado antes dos experimentos do sétimo ciclo:
 *
 * - E6, variação entre imagens: os talhões de E2 com cada imagem mensal alterada (nono-talhoes-gerar.py);
 *   mede o erro do algoritmo entre meses e o que ele faz com os alertas, e, com o σ medido, o alarme falso
 *   que o modelo de ruído de E1 prevê.
 * - E7, sementes novas: talhões e reservatórios que nenhum experimento anterior usou, para avaliar as
 *   regras que mudaram depois de ver E2, E3 e E5 (o ritmo das três últimas leituras, do oitavo ciclo, e a
 *   regra da primeira leitura, do nono) em dados que não serviram para escolhê-las.
 * - E3 refeito com linhas de base: maioria ("sempre em dia"), balanço hídrico com a climatologia do
 *   simulador e um oráculo que conhece o consumo e a evaporação reais, mas não a chuva futura; métricas por
 *   classe e o erro da data contando as previsões censuradas.
 * - E5 refeito com a regra do nono ciclo, nas séries de E2 e nas de E7.
 *
 * Usa as funções da plataforma do nono ciclo (apps/api/src/insights.ts).
 * Uso, a partir de apps/api:   npx tsx ../../docs/artigo/apoio/nono-analisar.ts AAAA-MM-DD
 * (AAAA-MM-DD: data dos registros de nono-rodar.py; os do sétimo ciclo são os de 2026-12-05)
 * Grava nono-resultado-AAAA-MM-DD.txt e nono-numeros-AAAA-MM-DD.json.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import * as nono from "../../../apps/api/src/insights.js";

const pasta = fileURLToPath(new URL(".", import.meta.url));
const data = process.argv[2];
if (!data) throw new Error("informe a data dos registros: AAAA-MM-DD");
const DATA_SETIMO = "2026-12-05";
const ler = <T,>(nome: string): T => JSON.parse(readFileSync(pasta + nome, "utf-8")) as T;

// ---------------------------------------------------------------- utilidades (as de setimo-analisar.ts)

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
  if (xs.length === 0) return Number.NaN;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};
function wilson(k: number, n: number): [number, number] {
  if (n === 0) return [Number.NaN, Number.NaN];
  const z = 1.96;
  const p = k / n;
  const den = 1 + (z * z) / n;
  const centro = (p + (z * z) / (2 * n)) / den;
  const meia = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / den;
  return [Math.max(0, centro - meia), Math.min(1, centro + meia)];
}
function bootstrapMediana(xs: readonly number[]): [number, number] {
  if (xs.length === 0) return [Number.NaN, Number.NaN];
  const rand = mulberry32(2026);
  const meds: number[] = [];
  for (let b = 0; b < 2000; b++) meds.push(mediana(xs.map(() => xs[Math.floor(rand() * xs.length)]!)));
  meds.sort((a, b) => a - b);
  return [meds[49]!, meds[1949]!];
}
const br = (x: number, casas = 1): string => (Number.isFinite(x) ? x.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas }) : "—");
const pct = (k: number, n: number): string => {
  const [lo, hi] = wilson(k, n);
  return `${k}/${n} (${br((100 * k) / Math.max(n, 1), 0)}%; IC95% ${br(100 * lo, 0)}–${br(100 * hi, 0)}%)`;
};
const proporcao = (k: number, n: number): { k: number; n: number; ic: [number, number] } => ({ k, n, ic: wilson(k, n) });
const linhas: string[] = [];
const escrever = (texto = ""): void => {
  linhas.push(texto);
  console.log(texto);
};
const numeros: Record<string, unknown> = {};

const MESES = ["2026-04", "2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11"] as const;
const DIA_MS = 86_400_000;
const DIAS_POR_MES = 30.44;
const AREA_HA = 1.44;
const noMeioDia = (dia: string): Date => new Date(`${dia}T12:00:00-03:00`);
const ponto = (dia: string, valor: number, i: number, unidade: string): nono.SeriesPoint => ({ analysisId: `m${i}`, at: noMeioDia(dia), value: valor, unit: unidade });

escrever(`NONO CICLO, FORA DO PLANO DE ANÁLISE DO SÉTIMO (registros do nono ciclo de ${data}; do sétimo, de ${DATA_SETIMO})`);
escrever("Regras: as da plataforma do nono ciclo (apps/api/src/insights.ts).");

// ---------------------------------------------------------------- talhões: alertas de queda

interface LeituraTalhao { cenario: string; semente: number; mes: string; vivas: number; perdaNoMes: number; valorLido: number | null; basis: string | null }
interface RegistroNonoTalhao extends LeituraTalhao {
  experimento: string; condicao: string; pixelM: number; status: string;
  alertas: { nivel: string; texto: string }[]; aConfirmar: unknown; quedaConfirmada: unknown;
}

/** O que a tela mostra de queda em cada mês do talhão, com as leituras medidas até ele (as de referência ficam fora, como na plataforma). */
interface QuedaNoMes {
  readonly doMes: boolean;
  readonly confirmada: { readonly dropMonth: string; readonly critica: boolean } | null;
  readonly criticoNoMes: boolean;
}
function quedasDoTalhao(regs: readonly LeituraTalhao[]): QuedaNoMes[] {
  return regs.map((r, i) => {
    const series = regs
      .slice(0, i + 1)
      .filter((x) => x.valorLido !== null && x.basis === "measured")
      .map((x, j) => ponto(`${x.mes}-15`, x.valorLido!, j, "árvores"));
    const insight = nono.buildTypeInsight({ type: "eucalyptus_count", areaHa: AREA_HA, settings: {}, series });
    const variacao = insight.comparison?.current.month === r.mes ? insight.indicators.find((x) => x.key === "treeChangePct") : undefined;
    const alertaDeVariacao = variacao !== undefined && (variacao.status === "warn" || variacao.status === "bad");
    const pendenteDoMes = insight.pending !== null && nono.monthKey(new Date(insight.pending.at)) === r.mes;
    const cd = insight.confirmedDrop;
    const alertas = nono.buildAlerts({ name: "T", type: "eucalyptus_count", insight, settings: {} });
    return {
      doMes: alertaDeVariacao || pendenteDoMes,
      confirmada: cd && cd.pct < -2 ? { dropMonth: cd.dropMonth, critica: cd.pct < -5 } : null,
      criticoNoMes: alertas.some((a) => a.level === "bad" && /perdeu|caiu/.test(a.message)),
    };
  });
}
const alarmeFalso = (q: QuedaNoMes, perdaPorMes: ReadonlyMap<string, number>): boolean =>
  q.doMes || (q.confirmada !== null && (perdaPorMes.get(q.confirmada.dropMonth) ?? 0) === 0);

type Contagem = { falso: number; criticoFalso: number; semPerda: number; d2: number; n2: number; d5: number; n5: number; d10: number; n10: number; crit10Seguinte: number; gradualComAlerta: number; gradualSeries: number };
const contagemVazia = (): Contagem => ({ falso: 0, criticoFalso: 0, semPerda: 0, d2: 0, n2: 0, d5: 0, n5: 0, d10: 0, n10: 0, crit10Seguinte: 0, gradualComAlerta: 0, gradualSeries: 0 });
function somar(conta: Contagem, quedas: readonly QuedaNoMes[], perdas: readonly number[], gradual: boolean): void {
  if (gradual) {
    conta.gradualSeries++;
    if (quedas.some((q) => q.doMes || q.confirmada !== null)) conta.gradualComAlerta++;
    return;
  }
  const perdaPorMes = new Map(MESES.map((m, i) => [m as string, perdas[i] ?? 0]));
  perdas.forEach((perda, i) => {
    if (i === 0) return;
    const q = quedas[i]!;
    if (perda === 0) {
      conta.semPerda++;
      if (alarmeFalso(q, perdaPorMes)) conta.falso++;
      // crítico de queda num mês sem perda, que não seja a confirmação de uma perda verdadeira anterior
      if (q.criticoNoMes && !(q.confirmada && (perdaPorMes.get(q.confirmada.dropMonth) ?? 0) > 0)) conta.criticoFalso++;
    } else if (perda === 0.02) {
      conta.n2++;
      if (q.doMes) conta.d2++;
    } else if (perda === 0.05) {
      conta.n5++;
      if (q.doMes) conta.d5++;
    } else {
      conta.n10++;
      if (q.doMes) conta.d10++;
      const seguinte = quedas[i + 1]?.confirmada;
      if (seguinte && seguinte.dropMonth === MESES[i] && seguinte.critica) conta.crit10Seguinte++;
    }
  });
}
const relatar = (rotulo: string, c: Contagem): void =>
  escrever(
    `  ${rotulo}: alarme falso ${pct(c.falso, c.semPerda)} (crítico ${c.criticoFalso}); alerta no mês da perda de 2% ${pct(c.d2, c.n2)}, de 5% ${pct(c.d5, c.n5)}, de 10% ${pct(c.d10, c.n10)} ` +
      `(crítico confirmado no mês seguinte à de 10% em ${c.crit10Seguinte}/${c.n10}); perda gradual com algum alerta de queda: ${c.gradualComAlerta}/${c.gradualSeries}`,
  );

/** Erro da contagem e ruído entre meses (variação lida − verdadeira, em p.p.) de um conjunto de talhões. */
function ruido(grupos: readonly (readonly LeituraTalhao[])[]): { erros: number[]; difs: number[]; referencias: number; recusadas: number } {
  const erros: number[] = [];
  const difs: number[] = [];
  let referencias = 0;
  let recusadas = 0;
  for (const regs of grupos) {
    regs.forEach((r, i) => {
      if (r.valorLido === null) recusadas++;
      else if (r.basis !== "measured") referencias++;
      else erros.push(((r.valorLido - r.vivas) / r.vivas) * 100);
      const ant = regs[i - 1];
      if (!ant || r.valorLido === null || ant.valorLido === null || r.basis !== "measured" || ant.basis !== "measured") return;
      difs.push((r.valorLido / ant.valorLido - r.vivas / ant.vivas) * 100);
    });
  }
  return { erros, difs, referencias, recusadas };
}
const desvio = (xs: readonly number[]): number => {
  const m = xs.reduce((a, b) => a + b, 0) / xs.length;
  return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1));
};

/** E1 com a contagem verdadeira de E2 e erro aleatório de desvio `sigma`: o alarme falso que o modelo prevê. */
function e1ComSigma(sigma: number, talhoesVerdade: readonly (readonly LeituraTalhao[])[]): Contagem {
  const rand = mulberry32(7);
  const conta = contagemVazia();
  for (let r = 0; r < 2000; r++) {
    for (const t of talhoesVerdade) {
      const regs = t.map((v) => ({ ...v, valorLido: Math.round(v.vivas * (1 + sigma * normal(rand))), basis: "measured" }));
      somar(conta, quedasDoTalhao(regs), t.map((v) => v.perdaNoMes), t[0]!.cenario === "gradual");
    }
  }
  return conta;
}

const agrupar = <T,>(xs: readonly T[], chave: (x: T) => string): T[][] => {
  const m = new Map<string, T[]>();
  for (const x of xs) m.set(chave(x), [...(m.get(chave(x)) ?? []), x]);
  return [...m.values()];
};

const registrosE2 = ler<{ registros: LeituraTalhao[] }>(`setimo-talhoes-${DATA_SETIMO}.json`).registros;
const registrosNonoT = ler<{ commit: string; registros: RegistroNonoTalhao[] }>(`nono-talhoes-${data}.json`);
const gruposE2 = agrupar(registrosE2, (r) => `${r.cenario}-${r.semente}`);
const conjuntos: { rotulo: string; grupos: LeituraTalhao[][] }[] = [
  { rotulo: "E2 (imagens do sétimo ciclo, sem alteração)", grupos: gruposE2 },
  ...["radiometrica", "completa"].map((c) => ({
    rotulo: `E6 ${c === "radiometrica" ? "radiométrica (contraste, brilho, iluminação, desfoque)" : "completa (radiométrica + recorte deslocado 1–3 px + pixel 0,3–0,5 m)"}`,
    grupos: agrupar(registrosNonoT.registros.filter((r) => r.experimento === "E6" && r.condicao === c), (r) => `${r.cenario}-${r.semente}`),
  })),
  { rotulo: "E7 (sementes novas, sem alteração)", grupos: agrupar(registrosNonoT.registros.filter((r) => r.experimento === "E7"), (r) => `${r.cenario}-${r.semente}`) },
];

escrever(`\nE6 E E7. TALHÕES: ERRO DO ALGORITMO ENTRE MESES E ALERTAS DE QUEDA (envios do commit ${registrosNonoT.commit})`);
const talhoesNumeros: Record<string, unknown> = {};
for (const { rotulo, grupos } of conjuntos) {
  const conta = contagemVazia();
  for (const regs of grupos) somar(conta, quedasDoTalhao(regs), regs.map((r) => r.perdaNoMes), regs[0]!.cenario === "gradual");
  const { erros, difs, referencias, recusadas } = ruido(grupos);
  const dp = desvio(difs);
  escrever(`${rotulo}: ${grupos.length} talhões, ${grupos.reduce((n, g) => n + g.length, 0)} imagens; ${referencias} devolvidas como referência, ${recusadas} recusadas`);
  escrever(
    `  erro da contagem nas ${erros.length} medidas: mediana ${br(mediana(erros))}%, de ${br(Math.min(...erros))} a ${br(Math.max(...erros))}%; ` +
      `ruído entre meses em ${difs.length} comparações: desvio-padrão ${br(dp, 2)} p.p. (σ ≈ ${br(dp / Math.SQRT2, 2)}% por leitura), de ${br(Math.min(...difs), 2)} a ${br(Math.max(...difs), 2)} p.p.`,
  );
  relatar("alertas", conta);
  talhoesNumeros[rotulo] = { ...conta, falsoIc: wilson(conta.falso, conta.semPerda), referencias, recusadas, erroMediano: mediana(erros), erroMin: Math.min(...erros), erroMax: Math.max(...erros), nComparacoes: difs.length, dpPp: dp, sigma: dp / Math.SQRT2 };
}
numeros.talhoes = talhoesNumeros;

// Conferência: os alertas recalculados aqui contra os que a tela mostrou nos envios de E7 (sem referência nem recusa)
{
  let iguais = 0;
  let total = 0;
  for (const regs of agrupar(registrosNonoT.registros.filter((r) => r.experimento === "E7"), (r) => `${r.cenario}-${r.semente}`)) {
    regs.forEach((r, i) => {
      const series = regs.slice(0, i + 1).map((x, j) => ponto(`${x.mes}-15`, x.valorLido!, j, "árvores"));
      const insight = nono.buildTypeInsight({ type: "eucalyptus_count", areaHa: AREA_HA, settings: {}, series });
      const local = nono.buildAlerts({ name: "x", type: "eucalyptus_count", insight, settings: {} }).map((a) => a.level).sort().join(",");
      const tela = r.alertas.map((a) => a.nivel).sort().join(",");
      total++;
      if (local === tela) iguais++;
    });
  }
  escrever(`conferência pela API (E7): níveis dos alertas recalculados iguais aos da tela em ${iguais} de ${total} meses`);
  // Conferido à mão em 5/dez: o mês divergente é um talhão gradual com falhas de 10,0% pela área nominal de
  // 1,44 ha (atenção) e de 9,99% pela área do polígono que o PostGIS calcula (em dia); não é defeito da regra
  if (iguais < total) escrever("  (a divergência fica no limiar de 10% das falhas: a análise usa a área nominal de 1,44 ha, e a plataforma, a área do polígono no PostGIS)");
  numeros.conferenciaApiTalhoes = { iguais, total };
}

// Alarme falso que o modelo de ruído de E1 prevê com o σ medido em cada condição, e o limiar que o manteria perto de 5%
{
  const verdadeE2 = agrupar(ler<LeituraTalhao[]>("desfalque2-verdade.json"), (r) => `${r.cenario}-${r.semente}`);
  escrever("\nE1 COM O σ MEDIDO (contagem verdadeira de E2 + erro aleatório independente entre meses; 2.000 réplicas por talhão)");
  const previstos: Record<string, unknown> = {};
  for (const { rotulo, grupos } of conjuntos) {
    const sigma = desvio(ruido(grupos).difs) / Math.SQRT2 / 100;
    const conta = e1ComSigma(sigma, verdadeE2);
    // Limiar de queda com cerca de 5% de alarme falso para a diferença de duas leituras independentes
    const limiar = 1.645 * sigma * Math.SQRT2 * 100;
    escrever(`  ${rotulo}: σ = ${br(sigma * 100, 2)}%; alarme falso previsto ${br((100 * conta.falso) / conta.semPerda)}% e alerta no mês da perda de 5% em ${br((100 * conta.d5) / conta.n5)}%; limiar de queda para cerca de 5% de alarme falso: ${br(limiar, 1)}%`);
    previstos[rotulo] = { sigma, falso: conta.falso / conta.semPerda, d5: conta.d5 / conta.n5, d10: conta.d10 / conta.n10, limiar5pct: limiar };
  }
  numeros.e1ComSigmaMedido = previstos;
}

// ---------------------------------------------------------------- E5 com a regra do nono ciclo

escrever("\nE5 COM A REGRA DO NONO CICLO (erros injetados nas leituras do algoritmo; talhões)");
interface Injecao { nome: string; f: (v: number) => number; erro: boolean; persiste: boolean }
const INJECOES: Injecao[] = [
  { nome: "contagem dobrada", f: (v) => v * 2, erro: true, persiste: false },
  { nome: "contagem 20% maior", f: (v) => v * 1.2, erro: true, persiste: false },
  { nome: "contagem 10% maior", f: (v) => v * 1.1, erro: true, persiste: false },
  { nome: "contagem 4% maior", f: (v) => v * 1.04, erro: true, persiste: false },
  { nome: "subcontagem de 30% num mês", f: (v) => v * 0.7, erro: true, persiste: false },
  { nome: "valor negativo", f: (v) => -v, erro: true, persiste: false },
  { nome: "controle: perda verdadeira de 5%", f: (v) => v * 0.95, erro: false, persiste: true },
  { nome: "controle: perda verdadeira de 10%", f: (v) => v * 0.9, erro: false, persiste: true },
  { nome: "controle: perda verdadeira de 30%", f: (v) => v * 0.7, erro: false, persiste: true },
];
/** Tipos de alerta crítico na tela com a série vista até `ate`, como na reanálise do oitavo ciclo. */
const criticos = (serie: readonly nono.SeriesPoint[], ate: number): string[] => {
  const insight = nono.buildTypeInsight({ type: "eucalyptus_count", areaHa: AREA_HA, settings: {}, series: serie.slice(0, ate + 1) });
  const mensagens = nono.buildAlerts({ name: "T", type: "eucalyptus_count", insight, settings: {} }).filter((a) => a.level === "bad").map((a) => a.message);
  return [...new Set(mensagens.map((m) => (/falhas de plantio/.test(m) ? "falhas" : /perdeu|caiu/.test(m) ? "queda" : `outro: ${m}`)))];
};
const seriesDe = (grupos: readonly (readonly LeituraTalhao[])[]): nono.SeriesPoint[][] =>
  grupos.map((regs) => regs.filter((r) => r.valorLido !== null && r.basis === "measured").map((r, i) => ponto(`${r.mes}-15`, r.valorLido!, i, "árvores")));
const e5: Record<string, unknown> = {};
for (const [rotulo, series] of [
  ["séries de E2 (as que mostraram o defeito da primeira leitura)", seriesDe(gruposE2)],
  ["séries de E7 (sementes novas)", seriesDe(conjuntos[3]!.grupos)],
] as const) {
  escrever(`[${rotulo}] ${series.length} séries, ${series.reduce((n, s) => n + s.length, 0)} leituras`);
  for (const inj of INJECOES) {
    let barrada = 0;
    let aConfirmar = 0;
    let aceita = 0;
    let retidas = 0;
    let criticoNovo = 0;
    let criticoNovoFalhas = 0;
    let criticoNovoPrimeiro = 0;
    let elegiveis = 0;
    for (const s of series) {
      const basais = new Set(nono.screenReadings({ type: "eucalyptus_count", areaHa: AREA_HA, settings: {}, series: s }).suspect.map((x) => x.analysisId));
      s.forEach((p, i) => {
        if (basais.has(p.analysisId)) return;
        elegiveis++;
        const injetada = s.map((q, j) => (j === i || (inj.persiste && j > i) ? { ...q, value: inj.f(q.value) } : q));
        const tela = nono.screenReadings({ type: "eucalyptus_count", areaHa: AREA_HA, settings: {}, series: injetada });
        const barradas = new Set(tela.suspect.map((x) => x.analysisId));
        if (barradas.has(p.analysisId)) barrada++;
        else if (tela.pending?.analysisId === p.analysisId) aConfirmar++;
        else aceita++;
        const seguinte = s[i + 1];
        if (!inj.persiste && seguinte && !basais.has(seguinte.analysisId) && barradas.has(seguinte.analysisId)) retidas++;
        if (!inj.persiste) {
          const sem = new Set(criticos(s, i));
          const novos = criticos(injetada, i).filter((m) => !sem.has(m));
          if (novos.length > 0) {
            criticoNovo++;
            if (novos.includes("falhas")) criticoNovoFalhas++;
            if (i === 0) criticoNovoPrimeiro++;
          }
        }
      });
    }
    const certo = inj.erro ? barrada : aceita + aConfirmar;
    escrever(
      `  ${inj.nome}: barrada ${barrada}, a confirmar ${aConfirmar}, aceita ${aceita} de ${elegiveis}; ${inj.erro ? "erro barrado" : "verdadeira não barrada"} ${pct(certo, elegiveis)}` +
        (inj.persiste ? "" : `; leitura correta seguinte retida: ${retidas}; alerta crítico novo no mês (qualquer tipo): ${criticoNovo} (de falhas ${criticoNovoFalhas}; na primeira leitura ${criticoNovoPrimeiro})`),
    );
    e5[`${rotulo} | ${inj.nome}`] = { barrada, aConfirmar, aceita, elegiveis, retidas, criticoNovo, criticoNovoFalhas, criticoNovoPrimeiro };
  }
}
numeros.e5 = e5;

// ---------------------------------------------------------------- reservatórios: métodos e linhas de base

interface Diario { dia: string; volume: number; consumo: number; evaporacao: number; chuvaMm: number; entrada: number }
interface LeituraVerdade { dia: string; volume: number; diasAteEsvaziar: number | null }
interface Reservatorio { nome: string; c0: number; leituras: LeituraVerdade[]; diario: Diario[] }
interface Verdade { capacidade: number; reservatorios: Reservatorio[] }
interface RegistroReservatorio { reservatorio: string; dia: string; status: string; valorLido: number | null; conferenciaApi?: boolean }

// Geometria e clima do simulador (secagem2-gerar.py): o balanço hídrico usa a climatologia dele, o melhor caso para esse método
const BORDA_M = 100;
const TALUDE = 3;
const FUNDO_M = BORDA_M - 2 * TALUDE * 4;
const BACIA_M2 = 30_000;
const volumeDoLado = (lado: number): number => {
  const d = (lado - FUNDO_M) / (2 * TALUDE);
  return (d / 3) * (lado ** 2 + FUNDO_M ** 2 + lado * FUNDO_M);
};
const ladoDoVolume = (v: number): number => {
  let baixo = FUNDO_M;
  let alto = BORDA_M;
  for (let k = 0; k < 60; k++) {
    const meio = (baixo + alto) / 2;
    if (volumeDoLado(meio) < v) baixo = meio;
    else alto = meio;
  }
  return (baixo + alto) / 2;
};
const fatorConsumo = (mes: number): number => (mes >= 5 && mes <= 9 ? 1.2 : mes === 4 || mes === 10 ? 1.0 : 0.6);
const evaporacaoM = (mes: number): number => (mes >= 5 && mes <= 10 ? 0.004 : 0.003);
const chanceDeChuva = (mes: number): number => (mes >= 10 || mes <= 3 ? 0.35 : mes === 4 || mes === 9 ? 0.12 : 0.02);
const HORIZONTE = "2027-12-31";
const somarDias = (dia: string, n: number): string => new Date(Date.parse(`${dia}T00:00:00Z`) + n * DIA_MS).toISOString().slice(0, 10);

/**
 * Dias até zerar, simulando dia a dia do dia da leitura até o horizonte com a chuva esperada (probabilidade x
 * 12 mm) no lugar da sorteada; `null` se não zera. `consumoDoDia` dá o consumo de cada dia.
 */
function balanco(v0: number, dia0: string, capacidade: number, consumoDoDia: (dia: string) => number): number | null {
  let v = v0;
  let dia = dia0;
  for (let n = 1; ; n++) {
    dia = somarDias(dia0, n);
    if (dia > HORIZONTE) return null;
    const mes = Number(dia.slice(5, 7));
    const lamina = v > 0 ? ladoDoVolume(v) ** 2 : FUNDO_M ** 2;
    const entrada = ((chanceDeChuva(mes) * 12) / 1000) * (lamina + BACIA_M2);
    v = Math.min(capacidade, Math.max(0, v - consumoDoDia(dia) - (v > 0 ? evaporacaoM(mes) * lamina : 0) + entrada));
    if (v <= 0) return n;
  }
}

type Classe = "ok" | "warn" | "bad";
const classeDeDias = (dias: number | null): Classe => (dias === null ? "ok" : dias / DIAS_POR_MES >= 3 ? "ok" : dias / DIAS_POR_MES >= 1 ? "warn" : "bad");
interface Caso { res: Reservatorio; dia: string; series: nono.SeriesPoint[]; verdadeDias: number | null; volumeVerdadeiro: number }
interface Metodo { nome: string; dias: (c: Caso, capacidade: number) => number | null }
const metodos: Metodo[] = [
  { nome: "maioria (sempre em dia)", dias: () => null },
  { nome: "consumo configurado exato", dias: (c) => c.series.at(-1)!.value / c.res.c0 },
  {
    nome: "ritmo das três últimas leituras (plataforma)",
    dias: (c, capacidade) => {
      const insight = nono.buildTypeInsight({ type: "pool_capacity", areaHa: 1, settings: { poolCapacityM3: capacidade }, series: c.series });
      const chega = insight.projection?.reachesAt;
      return chega ? (new Date(chega).getTime() - c.series.at(-1)!.at.getTime()) / DIA_MS : null;
    },
  },
  {
    nome: "balanço hídrico (climatologia do simulador)",
    dias: (c, capacidade) => balanco(c.series.at(-1)!.value, c.dia, capacidade, (dia) => c.res.c0 * fatorConsumo(Number(dia.slice(5, 7)))),
  },
  {
    nome: "oráculo (volume, consumo e evaporação reais; chuva esperada)",
    dias: (c, capacidade) => {
      const consumo = new Map(c.res.diario.map((d) => [d.dia, d.consumo]));
      return balanco(c.volumeVerdadeiro, c.dia, capacidade, (dia) => consumo.get(dia) ?? 0);
    },
  },
];

function casosDe(verdade: Verdade, registros: readonly RegistroReservatorio[]): Caso[] {
  const lista: Caso[] = [];
  for (const res of verdade.reservatorios) {
    const regs = registros.filter((r) => r.reservatorio === res.nome && !r.conferenciaApi);
    const pontos: nono.SeriesPoint[] = [];
    res.leituras.forEach((l, j) => {
      const reg = regs.find((x) => x.dia === l.dia);
      const valor = reg?.status === "done" ? reg.valorLido : null;
      if (valor === null) return;
      pontos.push(ponto(l.dia, valor, j, "m³"));
      if (j > 0 && pontos.length >= 2) lista.push({ res, dia: l.dia, series: [...pontos], verdadeDias: l.diasAteEsvaziar, volumeVerdadeiro: l.volume });
    });
  }
  return lista;
}

function avaliar(rotulo: string, verdade: Verdade, registros: readonly RegistroReservatorio[]): Record<string, unknown> {
  const lista = casosDe(verdade, registros);
  const resultado: Record<string, unknown> = {};
  const classes = { ok: 0, warn: 0, bad: 0 };
  for (const c of lista) classes[classeDeDias(c.verdadeDias)]++;
  escrever(`\n[${rotulo}] ${lista.length} previsões (volume lido pelo algoritmo); situação verdadeira: em dia ${classes.ok}, atenção ${classes.warn}, crítico ${classes.bad}`);
  for (const m of metodos) {
    const exatos: number[] = [];
    const limites: number[] = [];
    let perdidas = 0;
    let certasSemData = 0;
    const matriz: Record<Classe, Record<Classe, number>> = { ok: { ok: 0, warn: 0, bad: 0 }, warn: { ok: 0, warn: 0, bad: 0 }, bad: { ok: 0, warn: 0, bad: 0 } };
    for (const c of lista) {
      const previstos = m.dias(c, verdade.capacidade);
      matriz[classeDeDias(c.verdadeDias)][classeDeDias(previstos)]++;
      const ultima = c.series.at(-1)!.at;
      if (c.verdadeDias !== null && previstos !== null) exatos.push(Math.abs(previstos - c.verdadeDias));
      else if (c.verdadeDias !== null) perdidas++;
      else if (previstos !== null) limites.push(Math.max(0, (noMeioDia(HORIZONTE).getTime() - ultima.getTime()) / DIA_MS - previstos));
      else certasSemData++;
    }
    const n = lista.length;
    const comLimite = [...exatos, ...limites, ...Array<number>(perdidas).fill(Infinity), ...Array<number>(certasSemData).fill(0)];
    const acima = exatos.filter((e) => e > 30).length + perdidas + limites.filter((l) => l > 30).length;
    const indefinidos = limites.filter((l) => l <= 30).length;
    const ateTrinta = n - acima - indefinidos;
    const [lo, hi] = bootstrapMediana(exatos);
    const certos = matriz.ok.ok + matriz.warn.warn + matriz.bad.bad;
    const alertaEmDia = matriz.ok.warn + matriz.ok.bad;
    const emRisco = classes.warn + classes.bad;
    const riscoAvisado = matriz.warn.warn + matriz.warn.bad + matriz.bad.warn + matriz.bad.bad;
    escrever(`  ${m.nome}:`);
    escrever(
      `    data: exatas ${exatos.length}, mediana ${br(mediana(exatos), 0)} dias (IC95% ${br(lo, 0)}–${br(hi, 0)}); censuradas ${limites.length}; perdidas ${perdidas}; certas sem data ${certasSemData}; ` +
        `mediana sobre as ${n}, com a censura no limite inferior: ${Number.isFinite(mediana(comLimite)) ? `${br(mediana(comLimite), 0)} dias` : "sem limite"}; erro de até 30 dias: ${pct(ateTrinta, n)}`,
    );
    escrever(
      `    situação: certa ${pct(certos, n)}; crítico mostrado como crítico ${pct(matriz.bad.bad, classes.bad)}; em risco (atenção ou crítico) avisado ${pct(riscoAvisado, emRisco)}; ` +
        `alarme em mês em dia ${pct(alertaEmDia, classes.ok)}; crítico mostrado em dia ${matriz.bad.ok}`,
    );
    escrever(`    matriz (verdade → mostrado, colunas em dia/atenção/crítico): em dia ${matriz.ok.ok}/${matriz.ok.warn}/${matriz.ok.bad}; atenção ${matriz.warn.ok}/${matriz.warn.warn}/${matriz.warn.bad}; crítico ${matriz.bad.ok}/${matriz.bad.warn}/${matriz.bad.bad}`);
    resultado[m.nome] = {
      n, exatas: exatos.length, mediana: mediana(exatos), ic: [lo, hi], censuradas: limites.length, perdidas, certasSemData,
      medianaTodas: mediana(comLimite), ateTrinta: proporcao(ateTrinta, n), certos: proporcao(certos, n),
      criticoComoCritico: proporcao(matriz.bad.bad, classes.bad), riscoAvisado: proporcao(riscoAvisado, emRisco), alarmeEmDia: proporcao(alertaEmDia, classes.ok), criticoEmDia: matriz.bad.ok, matriz,
    };
  }
  return { classes, metodos: resultado };
}

escrever("\nRESERVATÓRIOS: MÉTODOS E LINHAS DE BASE (data de esvaziamento e situação dos meses até esvaziar)");
const verdadeE3 = ler<Verdade>("secagem2-verdade.json");
const regsE3 = ler<{ registros: RegistroReservatorio[] }>(`setimo-reservatorios-${DATA_SETIMO}.json`).registros;
const verdadeE7 = ler<Verdade>("nono-reservatorios-verdade.json");
const regsE7 = ler<{ commit: string; registros: RegistroReservatorio[] }>(`nono-reservatorios-${data}.json`);
numeros.reservatorios = {
  e3: avaliar("E3, sementes do sétimo ciclo (as que levaram à troca pelo ritmo)", verdadeE3, regsE3),
  e7: avaliar(`E7, sementes novas (envios do commit ${regsE7.commit})`, verdadeE7, regsE7.registros),
};
// Viés do volume lido contra o verdadeiro, nas leituras acima de 1.000 m³, e o nível mais alto simulado
for (const [rotulo, verdade, registros] of [["E3", verdadeE3, regsE3], ["E7", verdadeE7, regsE7.registros]] as const) {
  const vies: number[] = [];
  let nivelMax = 0;
  for (const res of verdade.reservatorios) {
    for (const l of res.leituras) {
      nivelMax = Math.max(nivelMax, l.volume / verdade.capacidade);
      const reg = registros.find((r) => r.reservatorio === res.nome && r.dia === l.dia && !r.conferenciaApi);
      if (reg?.status === "done" && reg.valorLido !== null && l.volume > 1000) vies.push(((reg.valorLido - l.volume) / l.volume) * 100);
    }
  }
  const recusadas = registros.filter((r) => !r.conferenciaApi && r.status !== "done").length;
  escrever(
    `${rotulo === "E3" ? "\n" : ""}${rotulo}, volume lido contra o verdadeiro nas ${vies.length} leituras acima de 1.000 m³: mediana ${br(mediana(vies))}%, de ${br(Math.min(...vies))} a ${br(Math.max(...vies))}%; ` +
      `leituras recusadas: ${recusadas}; maior nível verdadeiro nas leituras: ${br(nivelMax * 100)}% da capacidade`,
  );
  numeros[`vies${rotulo}`] = { n: vies.length, mediana: mediana(vies), min: Math.min(...vies), max: Math.max(...vies), recusadas, nivelMax };
}

writeFileSync(`${pasta}nono-resultado-${data}.txt`, linhas.join("\n") + "\n", "utf-8");
writeFileSync(`${pasta}nono-numeros-${data}.json`, JSON.stringify(numeros, null, 1), "utf-8");

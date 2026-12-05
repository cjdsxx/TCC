/**
 * Contas do nono ciclo, todas fora do plano de análise gravado antes dos experimentos do sétimo ciclo:
 *
 * - E7, sementes novas: 40 talhões e 100 reservatórios que nenhum experimento anterior usou, para avaliar
 *   as regras que mudaram depois de ver E2, E3 e E5 (o ritmo das três últimas leituras, do oitavo ciclo, e a
 *   regra da primeira leitura, do nono) em dados que não serviram para escolhê-las.
 * - E6, variação entre imagens: os talhões de E7 com cada imagem mensal alterada (nono-talhoes-gerar.py);
 *   mede o erro do algoritmo entre meses e o que ele faz com os alertas e com as perdas verdadeiras.
 * - Reservatórios de E3 e E7 com todos os cálculos: os do plano (consumo, ritmo, reta do sexto ciclo), uma
 *   janela de seis meses e três linhas de base (maioria, balanço hídrico e oráculo sem a chuva), com o volume
 *   lido e com o verdadeiro; E4 (projeção) também no E7.
 * - E5 refeito com a regra do nono ciclo, nas séries de E2 e de E7, contando também as perdas verdadeiras
 *   que um erro injetado apaga, e quedas espúrias injetadas no reservatório.
 * - Conferência dos envios do sétimo ciclo: as imagens de E2 e E3 reenviadas devem dar as mesmas leituras.
 *
 * Intervalos de 95%: Wilson para proporções, e por reamostragem das unidades (talhões ou reservatórios,
 * 2.000 vezes), porque as observações de uma mesma unidade não são independentes.
 *
 * Usa as funções da plataforma do nono ciclo (apps/api/src/insights.ts) e, para a reta, a cópia do sexto.
 * Uso, a partir de apps/api:   npx tsx ../../docs/artigo/apoio/nono-analisar.ts AAAA-MM-DD
 * (AAAA-MM-DD: data dos registros de nono-rodar.py; os do sétimo ciclo são os de 2026-12-05)
 * Grava nono-resultado-AAAA-MM-DD.txt e nono-numeros-AAAA-MM-DD.json.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import * as nono from "../../../apps/api/src/insights.js";
import * as sexto from "./insights-sexto-ciclo.js";

const pasta = fileURLToPath(new URL(".", import.meta.url));
const data = process.argv[2];
if (!data) throw new Error("informe a data dos registros: AAAA-MM-DD");
const DATA_SETIMO = "2026-12-05";
const ler = <T,>(nome: string): T => JSON.parse(readFileSync(pasta + nome, "utf-8")) as T;

// ---------------------------------------------------------------- utilidades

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
const percentis = (xs: number[]): [number, number] => {
  if (xs.length === 0) return [Number.NaN, Number.NaN];
  xs.sort((a, b) => a - b);
  return [xs[Math.floor(0.025 * xs.length)]!, xs[Math.ceil(0.975 * xs.length) - 1]!];
};
/** Intervalo de 95% de Σk/Σn reamostrando as unidades (talhões ou reservatórios), e não as observações. */
function bootstrapRazao(unidades: readonly { k: number; n: number }[]): [number, number] {
  if (unidades.length === 0) return [Number.NaN, Number.NaN];
  const rand = mulberry32(2027);
  const razoes: number[] = [];
  for (let b = 0; b < 2000; b++) {
    let k = 0;
    let n = 0;
    for (let i = 0; i < unidades.length; i++) {
      const u = unidades[Math.floor(rand() * unidades.length)]!;
      k += u.k;
      n += u.n;
    }
    if (n > 0) razoes.push(k / n);
  }
  return percentis(razoes);
}
/** Intervalo de 95% da mediana dos erros, reamostrando as unidades com todos os erros de cada uma. */
function bootstrapMedianaUnidades(porUnidade: readonly (readonly number[])[]): [number, number] {
  const comErros = porUnidade.filter((xs) => xs.length > 0);
  if (comErros.length === 0) return [Number.NaN, Number.NaN];
  const rand = mulberry32(2026);
  const meds: number[] = [];
  for (let b = 0; b < 2000; b++) {
    const amostra: number[] = [];
    for (let i = 0; i < comErros.length; i++) amostra.push(...comErros[Math.floor(rand() * comErros.length)]!);
    meds.push(mediana(amostra));
  }
  return percentis(meds);
}
const br = (x: number, casas = 1): string => (Number.isFinite(x) ? x.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas }) : "—");
const pct = (k: number, n: number): string => {
  const [lo, hi] = wilson(k, n);
  return `${k}/${n} (${br((100 * k) / Math.max(n, 1), 0)}%; Wilson ${br(100 * lo, 0)}–${br(100 * hi, 0)}%)`;
};
const pctU = (unidades: readonly { k: number; n: number }[]): string => {
  const k = unidades.reduce((s, u) => s + u.k, 0);
  const n = unidades.reduce((s, u) => s + u.n, 0);
  const [lo, hi] = bootstrapRazao(unidades);
  return `${pct(k, n)}; por unidade ${br(100 * lo, 0)}–${br(100 * hi, 0)}%`;
};
const linhas: string[] = [];
const escrever = (texto = ""): void => {
  linhas.push(texto);
  console.log(texto);
};
const numeros: Record<string, unknown> = {};
const agrupar = <T,>(xs: readonly T[], chave: (x: T) => string): T[][] => {
  const m = new Map<string, T[]>();
  for (const x of xs) m.set(chave(x), [...(m.get(chave(x)) ?? []), x]);
  return [...m.values()];
};
const desvio = (xs: readonly number[]): number => {
  const m = xs.reduce((a, b) => a + b, 0) / xs.length;
  return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1));
};

const DIA_MS = 86_400_000;
const DIAS_POR_MES = 30.44;
const AREA_HA = 1.44;
const noMeioDia = (dia: string): Date => new Date(`${dia}T12:00:00-03:00`);
const ponto = (dia: string, valor: number, i: number, unidade: string): nono.SeriesPoint => ({ analysisId: `m${i}`, at: noMeioDia(dia), value: valor, unit: unidade });

escrever(`NONO CICLO, FORA DO PLANO DE ANÁLISE DO SÉTIMO (registros do nono ciclo de ${data}; do sétimo, de ${DATA_SETIMO})`);
escrever("Regras: as da plataforma do nono ciclo (apps/api/src/insights.ts). IC: Wilson e, quando indicado, por reamostragem de unidades.");

// ---------------------------------------------------------------- talhões: alertas de queda

interface LeituraTalhao { cenario: string; semente: number; mes: string; vivas: number; perdaNoMes: number; valorLido: number | null; basis: string | null }
interface RegistroNonoTalhao extends LeituraTalhao {
  experimento: string; condicao: string; pixelM: number; status: string;
  alertas: { nivel: string; texto: string }[];
}

interface QuedaNoMes {
  readonly doMes: boolean;
  readonly confirmada: { readonly dropMonth: string; readonly critica: boolean } | null;
  readonly criticoNoMes: boolean;
}
/** O que a tela mostra de queda em cada mês do talhão, com as leituras medidas até ele. */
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
/**
 * Variante da confirmação, só na análise (a plataforma não a tem): a queda só é desmentida quando as duas
 * leituras seguintes ficam mais perto do nível anterior. A queda do ponto j, desmentida pela leitura j+1,
 * seria desmentida na variante se a regra da plataforma também a desmentisse com a leitura j+2 no lugar da
 * j+1. Sem leitura j+2, ela segue a confirmar no fim da série.
 */
const desmentidaNaVariante = (serie: readonly nono.SeriesPoint[], j: number): boolean => {
  if (j + 2 >= serie.length) return false;
  const sem = serie.filter((_, k) => k !== j + 1);
  return nono
    .screenReadings({ type: "eucalyptus_count", areaHa: AREA_HA, settings: {}, series: sem })
    .suspect.some((x) => x.analysisId === serie[j]!.analysisId && /subcontagem/.test(x.reason));
};
const alarmeFalso = (q: QuedaNoMes, perdaPorMes: ReadonlyMap<string, number>): boolean =>
  q.doMes || (q.confirmada !== null && (perdaPorMes.get(q.confirmada.dropMonth) ?? 0) === 0);

type Contagem = { falso: number; criticoFalso: number; semPerda: number; d2: number; n2: number; d5: number; n5: number; d10: number; n10: number; crit10Seguinte: number; gradualComAlerta: number; gradualSeries: number; apagadas10: number; apagadas5: number };
const contagemVazia = (): Contagem => ({ falso: 0, criticoFalso: 0, semPerda: 0, d2: 0, n2: 0, d5: 0, n5: 0, d10: 0, n10: 0, crit10Seguinte: 0, gradualComAlerta: 0, gradualSeries: 0, apagadas10: 0, apagadas5: 0 });
function contar(regs: readonly LeituraTalhao[]): Contagem {
  const conta = contagemVazia();
  const quedas = quedasDoTalhao(regs);
  const perdas = regs.map((r) => r.perdaNoMes);
  if (regs[0]!.cenario === "gradual") {
    conta.gradualSeries++;
    if (quedas.some((q) => q.doMes || q.confirmada !== null)) conta.gradualComAlerta++;
    return conta;
  }
  const perdaPorMes = new Map(regs.map((r) => [r.mes, r.perdaNoMes]));
  perdas.forEach((perda, i) => {
    if (i === 0) return;
    const q = quedas[i]!;
    if (perda === 0) {
      conta.semPerda++;
      if (alarmeFalso(q, perdaPorMes)) conta.falso++;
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
      if (seguinte && seguinte.dropMonth === regs[i]!.mes && seguinte.critica) conta.crit10Seguinte++;
    }
  });
  // Perdas verdadeiras que a confirmação descartou como subcontagem ao fim da série
  const series = regs.filter((x) => x.valorLido !== null && x.basis === "measured").map((x) => ({ x, p: ponto(`${x.mes}-15`, x.valorLido!, 0, "árvores") }));
  const tela = nono.screenReadings({ type: "eucalyptus_count", areaHa: AREA_HA, settings: {}, series: series.map((s, j) => ({ ...s.p, analysisId: `m${j}` })) });
  tela.suspect.forEach((s) => {
    const mes = s.at.slice(0, 7);
    const perda = perdaPorMes.get(mes) ?? 0;
    if (/subcontagem/.test(s.reason) && perda >= 0.1) conta.apagadas10++;
    else if (/subcontagem/.test(s.reason) && perda >= 0.05) conta.apagadas5++;
  });
  return conta;
}
const somarContagens = (cs: readonly Contagem[]): Contagem => {
  const t = contagemVazia();
  for (const c of cs) for (const k of Object.keys(t) as (keyof Contagem)[]) t[k] += c[k];
  return t;
};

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

function e1ComSigma(sigma: number, talhoesVerdade: readonly (readonly LeituraTalhao[])[]): Contagem {
  const rand = mulberry32(7);
  const contas: Contagem[] = [];
  for (let r = 0; r < 2000; r++) {
    for (const t of talhoesVerdade) {
      contas.push(contar(t.map((v) => ({ ...v, valorLido: Math.round(v.vivas * (1 + sigma * normal(rand))), basis: "measured" }))));
    }
  }
  return somarContagens(contas);
}

const registrosE2 = ler<{ registros: LeituraTalhao[] }>(`setimo-talhoes-${DATA_SETIMO}.json`).registros;
const registrosNonoT = ler<{ commit: string; codigoAlterado: boolean; registros: RegistroNonoTalhao[] }>(`nono-talhoes-${data}.json`);
const gruposE2 = agrupar(registrosE2, (r) => `${r.cenario}-${r.semente}`);
const grupoNono = (exp: string, cond: string): RegistroNonoTalhao[][] =>
  agrupar(registrosNonoT.registros.filter((r) => r.experimento === exp && r.condicao === cond), (r) => `${r.cenario}-${r.semente}`);
const conjuntos: { rotulo: string; grupos: LeituraTalhao[][] }[] = [
  { rotulo: "E2 (sétimo ciclo, 10 talhões)", grupos: gruposE2 },
  { rotulo: "E7 (sementes novas, sem alteração)", grupos: grupoNono("E7", "sem alteração") },
  { rotulo: "E6 radiométrica (talhões de E7; contraste, brilho, iluminação, desfoque)", grupos: grupoNono("E6", "radiometrica") },
  { rotulo: "E6 completa (talhões de E7; radiométrica + recorte deslocado 1–3 px + pixel 0,3–0,5 m)", grupos: grupoNono("E6", "completa") },
];

escrever(`\nTALHÕES: ERRO DO ALGORITMO ENTRE MESES, ALERTAS DE QUEDA E PERDAS APAGADAS (envios do nono ciclo no commit ${registrosNonoT.commit}${registrosNonoT.codigoAlterado ? ", com código alterado" : ", sem código alterado"})`);
const talhoesNumeros: Record<string, unknown> = {};
for (const { rotulo, grupos } of conjuntos) {
  const porTalhao = grupos.map(contar);
  const c = somarContagens(porTalhao);
  const { erros, difs, referencias, recusadas } = ruido(grupos);
  const dp = desvio(difs);
  const esp = porTalhao.filter((_, i) => grupos[i]![0]!.cenario === "espalhada");
  escrever(`${rotulo}: ${grupos.length} talhões, ${grupos.reduce((n, g) => n + g.length, 0)} imagens; ${referencias} devolvidas como referência, ${recusadas} recusadas`);
  escrever(
    `  erro da contagem nas ${erros.length} medidas: mediana ${br(mediana(erros))}%, de ${br(Math.min(...erros))} a ${br(Math.max(...erros))}%; ` +
      `ruído entre meses em ${difs.length} comparações: desvio-padrão ${br(dp, 2)} p.p. (σ ≈ ${br(dp / Math.SQRT2, 2)}% por leitura)`,
  );
  escrever(`  alarme falso: ${pctU(esp.map((x) => ({ k: x.falso, n: x.semPerda })))}; crítico falso: ${c.criticoFalso}`);
  escrever(
    `  alerta no mês da perda de 2%: ${pct(c.d2, c.n2)}; de 5%: ${pctU(esp.map((x) => ({ k: x.d5, n: x.n5 })))}; de 10%: ${pctU(esp.map((x) => ({ k: x.d10, n: x.n10 })))}`,
  );
  escrever(
    `  crítico confirmado no mês seguinte à perda de 10%: ${c.crit10Seguinte}/${c.n10}; perdas verdadeiras descartadas como subcontagem: de 10% ${c.apagadas10}/${c.n10}, de 5% ${c.apagadas5}/${c.n5}; ` +
      `gradual com algum alerta de queda: ${c.gradualComAlerta}/${c.gradualSeries}`,
  );
  talhoesNumeros[rotulo] = { ...c, falsoIcUnidade: bootstrapRazao(esp.map((x) => ({ k: x.falso, n: x.semPerda }))), falsoIcWilson: wilson(c.falso, c.semPerda), referencias, recusadas, erroMediano: mediana(erros), erroMin: Math.min(...erros), erroMax: Math.max(...erros), nComparacoes: difs.length, dpPp: dp, sigma: dp / Math.SQRT2 };
}
numeros.talhoes = talhoesNumeros;

escrever("\nVARIANTE DA CONFIRMAÇÃO, SÓ NA ANÁLISE (desmentir a queda só quando as duas leituras seguintes ficam mais perto do nível anterior)");
{
  const variante: Record<string, unknown> = {};
  for (const { rotulo, grupos } of conjuntos) {
    const v = { verdadeirasAtual: 0, verdadeirasVariante: 0, verdadeirasPendentes: 0, falsasAtual: 0, falsasDesmentidasNaVariante: 0, falsasConfirmadasNaVariante: 0 };
    for (const regs of grupos) {
      const medidas = regs.filter((r) => r.valorLido !== null && r.basis === "measured");
      const serie = medidas.map((r, j) => ponto(`${r.mes}-15`, r.valorLido!, j, "árvores"));
      const tela = nono.screenReadings({ type: "eucalyptus_count", areaHa: AREA_HA, settings: {}, series: serie });
      for (const s of tela.suspect) {
        if (!/subcontagem/.test(s.reason)) continue;
        const j = serie.findIndex((p) => p.analysisId === s.analysisId);
        const semJ2 = j + 2 >= serie.length;
        const desmentida = desmentidaNaVariante(serie, j);
        if (medidas[j]!.perdaNoMes >= 0.05) {
          v.verdadeirasAtual++;
          if (desmentida) v.verdadeirasVariante++;
          else if (semJ2) v.verdadeirasPendentes++;
        } else {
          v.falsasAtual++;
          if (desmentida) v.falsasDesmentidasNaVariante++;
          else if (!semJ2) v.falsasConfirmadasNaVariante++;
        }
      }
    }
    escrever(
      `  ${rotulo}: perdas verdadeiras de 5% ou mais descartadas como subcontagem: ${v.verdadeirasAtual} pela regra da plataforma, ${v.verdadeirasVariante} pela variante ` +
        `(${v.verdadeirasPendentes} a confirmar no fim da série); quedas acima do limiar em mês com perda menor que 5%, desmentidas pela regra: ${v.falsasAtual}, ` +
        `das quais ${v.falsasDesmentidasNaVariante} também pela variante, com um mês a mais a confirmar, e ${v.falsasConfirmadasNaVariante} confirmadas pela variante, alarme crítico falso`,
    );
    variante[rotulo] = v;
  }
  numeros.varianteDaConfirmacao = variante;
}

// Conferência: os alertas recalculados contra os que a tela mostrou nos envios de E7
{
  let iguais = 0;
  let total = 0;
  for (const regs of grupoNono("E7", "sem alteração")) {
    regs.forEach((r, i) => {
      const series = regs.slice(0, i + 1).map((x, j) => ponto(`${x.mes}-15`, x.valorLido!, j, "árvores"));
      const insight = nono.buildTypeInsight({ type: "eucalyptus_count", areaHa: AREA_HA, settings: {}, series });
      const local = nono.buildAlerts({ name: "x", type: "eucalyptus_count", insight, settings: {} }).map((a) => a.level).sort().join(",");
      total++;
      if (local === r.alertas.map((a) => a.nivel).sort().join(",")) iguais++;
    });
  }
  escrever(`conferência pela API (E7): níveis dos alertas recalculados iguais aos da tela em ${iguais} de ${total} meses (a análise usa a área nominal de 1,44 ha; a plataforma, a do polígono no PostGIS)`);
  numeros.conferenciaApiTalhoes = { iguais, total };
}

{
  const verdadeE2 = agrupar(ler<LeituraTalhao[]>("desfalque2-verdade.json"), (r) => `${r.cenario}-${r.semente}`);
  escrever("\nE1 COM O σ MEDIDO (contagem verdadeira de E2 + erro aleatório independente entre meses; 2.000 réplicas por talhão)");
  const previstos: Record<string, unknown> = {};
  for (const { rotulo, grupos } of conjuntos) {
    const sigma = desvio(ruido(grupos).difs) / Math.SQRT2 / 100;
    const c = e1ComSigma(sigma, verdadeE2);
    const limiar = 1.645 * sigma * Math.SQRT2 * 100;
    // Chance de uma perda verdadeira de 5% passar do limiar que dá 5% de alarme falso
    const z = (limiar - 5) / (sigma * Math.SQRT2 * 100);
    const passa5 = 1 - 0.5 * (1 + erf(z / Math.SQRT2));
    escrever(`  ${rotulo}: σ = ${br(sigma * 100, 2)}%; alarme falso previsto ${br((100 * c.falso) / c.semPerda)}%; alerta no mês da perda de 5% em ${br((100 * c.d5) / c.n5)}%; limiar para cerca de 5% de alarme falso: ${br(limiar, 1)}%, que uma perda de 5% passa em ${br(100 * passa5, 0)}% dos meses`);
    previstos[rotulo] = { sigma, falso: c.falso / c.semPerda, d5: c.d5 / c.n5, limiar5pct: limiar, passa5 };
  }
  numeros.e1ComSigmaMedido = previstos;
}

/** Função erro (Abramowitz e Stegun 7.1.26), para a normal acumulada. */
function erf(x: number): number {
  const s = Math.sign(x);
  const a = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * a);
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a);
  return s * y;
}

// ---------------------------------------------------------------- E5 com a regra do nono ciclo

escrever("\nE5 COM A REGRA DO NONO CICLO (erros injetados nas leituras do algoritmo)");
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
const criticos = (serie: readonly nono.SeriesPoint[], ate: number): string[] => {
  const insight = nono.buildTypeInsight({ type: "eucalyptus_count", areaHa: AREA_HA, settings: {}, series: serie.slice(0, ate + 1) });
  const mensagens = nono.buildAlerts({ name: "T", type: "eucalyptus_count", insight, settings: {} }).filter((a) => a.level === "bad").map((a) => a.message);
  return [...new Set(mensagens.map((m) => (/falhas de plantio/.test(m) ? "falhas" : /perdeu|caiu/.test(m) ? "queda" : `outro: ${m}`)))];
};
interface SerieComVerdade { pontos: nono.SeriesPoint[]; perdas: number[] }
const seriesDe = (grupos: readonly (readonly LeituraTalhao[])[]): SerieComVerdade[] =>
  grupos.map((regs) => {
    const medidas = regs.filter((r) => r.valorLido !== null && r.basis === "measured");
    return { pontos: medidas.map((r, i) => ponto(`${r.mes}-15`, r.valorLido!, i, "árvores")), perdas: medidas.map((r) => r.perdaNoMes) };
  });
const e5: Record<string, unknown> = {};
for (const [rotulo, series] of [
  ["séries de E2 (as que mostraram o defeito da primeira leitura)", seriesDe(gruposE2)],
  ["séries de E7 (sementes novas)", seriesDe(grupoNono("E7", "sem alteração"))],
] as const) {
  escrever(`[${rotulo}] ${series.length} séries, ${series.reduce((n, s) => n + s.pontos.length, 0)} leituras`);
  for (const inj of INJECOES) {
    let barrada = 0;
    let aConfirmar = 0;
    let aceita = 0;
    let retidas = 0;
    let criticoNovo = 0;
    let apagaPerda = 0;
    let apagaPerdaVariante = 0;
    let apagaPerdaSoAdiada = 0;
    let elegiveis = 0;
    for (const { pontos: s, perdas } of series) {
      const telaBase = nono.screenReadings({ type: "eucalyptus_count", areaHa: AREA_HA, settings: {}, series: s });
      const basais = new Set(telaBase.suspect.map((x) => x.analysisId));
      const naSerieBase = new Set([...telaBase.accepted.map((x) => x.analysisId), ...(telaBase.pending ? [telaBase.pending.analysisId] : [])]);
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
          if (criticos(injetada, i).some((m) => !sem.has(m))) criticoNovo++;
          // Uma perda verdadeira de 5% ou mais, em outro mês, que estava na série e o erro injetado apagou
          const apagadas = s.flatMap((q, j) => (j !== i && perdas[j]! >= 0.05 && naSerieBase.has(q.analysisId) && barradas.has(q.analysisId) ? [j] : []));
          if (apagadas.length > 0) apagaPerda++;
          // Na variante da confirmação, a perda apagada como subcontagem só some se a leitura j+2 também a desmentir
          const apagadaNaVariante = (j: number): boolean => {
            const motivo = tela.suspect.find((x) => x.analysisId === s[j]!.analysisId)?.reason ?? "";
            return !/subcontagem/.test(motivo) || desmentidaNaVariante(injetada, j);
          };
          if (apagadas.some(apagadaNaVariante)) apagaPerdaVariante++;
          // Sem a leitura de dois meses depois, a variante não decide: a perda fica a confirmar no fim da série
          else if (apagadas.some((j) => j + 2 >= s.length)) apagaPerdaSoAdiada++;
        }
      });
    }
    const certo = inj.erro ? barrada : aceita + aConfirmar;
    escrever(
      `  ${inj.nome}: barrada ${barrada}, a confirmar ${aConfirmar}, aceita ${aceita} de ${elegiveis}; ${inj.erro ? "erro barrado" : "verdadeira não barrada"} ${pct(certo, elegiveis)}` +
        (inj.persiste ? "" : `; leitura correta seguinte retida: ${retidas}; alerta crítico novo no mês: ${criticoNovo}; perda verdadeira de outro mês apagada: ${apagaPerda} (na variante da confirmação: ${apagaPerdaVariante}; nela, só adiada para depois do fim da série: ${apagaPerdaSoAdiada})`),
    );
    e5[`${rotulo} | ${inj.nome}`] = { barrada, aConfirmar, aceita, elegiveis, retidas, criticoNovo, apagaPerda, apagaPerdaVariante, apagaPerdaSoAdiada };
  }
}
numeros.e5 = e5;

// ---------------------------------------------------------------- reservatórios

interface Diario { dia: string; volume: number; consumo: number }
interface LeituraVerdade { dia: string; volume: number; diasAteEsvaziar: number | null }
interface Reservatorio { nome: string; c0: number; leituras: LeituraVerdade[]; diario: Diario[] }
interface Verdade { capacidade: number; reservatorios: Reservatorio[] }
interface RegistroReservatorio { reservatorio: string; dia: string; status: string; valorLido: number | null; conferenciaApi?: boolean }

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

/** Dias até zerar, simulando dia a dia com a chuva esperada; `null` se não zera até o horizonte. */
function balanco(v0: number, dia0: string, capacidade: number, consumoDoDia: (dia: string) => number): number | null {
  let v = v0;
  for (let n = 1; ; n++) {
    const dia = somarDias(dia0, n);
    if (dia > HORIZONTE) return null;
    const mes = Number(dia.slice(5, 7));
    const lamina = v > 0 ? ladoDoVolume(v) ** 2 : FUNDO_M ** 2;
    const entrada = ((chanceDeChuva(mes) * 12) / 1000) * (lamina + BACIA_M2);
    v = Math.min(capacidade, Math.max(0, v - consumoDoDia(dia) - (v > 0 ? evaporacaoM(mes) * lamina : 0) + entrada));
    if (v <= 0) return n;
  }
}
/** Inclinação de mínimos quadrados das `k` últimas leituras mensais, por mês de calendário. */
function inclinacao(series: readonly nono.SeriesPoint[], k: number): number | null {
  const mensal = nono.monthlySeries(series).slice(-k);
  if (mensal.length < 2) return null;
  const xs = mensal.map((p) => Number(p.month.slice(0, 4)) * 12 + Number(p.month.slice(5, 7)));
  const ys = mensal.map((p) => p.value);
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
  const my = ys.reduce((a, b) => a + b, 0) / ys.length;
  let sxx = 0;
  let sxy = 0;
  xs.forEach((x, i) => {
    sxx += (x - mx) ** 2;
    sxy += (x - mx) * (ys[i]! - my);
  });
  return sxx === 0 ? null : sxy / sxx;
}

type Classe = "ok" | "warn" | "bad";
const classeDeDias = (dias: number | null): Classe => (dias === null ? "ok" : dias / DIAS_POR_MES >= 3 ? "ok" : dias / DIAS_POR_MES >= 1 ? "warn" : "bad");
interface Caso { res: Reservatorio; dia: string; series: nono.SeriesPoint[]; verdadeDias: number | null; volumeVerdadeiro: number }
interface Metodo { nome: string; dias: (c: Caso, capacidade: number) => number | null }
const diasPelaProjecao = (insight: { projection: { reachesAt: string | null } | null }, ultima: Date): number | null => {
  const chega = insight.projection?.reachesAt;
  return chega ? (new Date(chega).getTime() - ultima.getTime()) / DIA_MS : null;
};
const METODOS: Metodo[] = [
  { nome: "maioria (sempre sem risco)", dias: () => null },
  { nome: "consumo configurado exato", dias: (c) => c.series.at(-1)!.value / c.res.c0 },
  {
    nome: "ritmo das três últimas leituras (plataforma)",
    dias: (c, capacidade) => diasPelaProjecao(nono.buildTypeInsight({ type: "pool_capacity", areaHa: 1, settings: { poolCapacityM3: capacidade }, series: c.series }), c.series.at(-1)!.at),
  },
  {
    nome: "reta de todas as leituras (sexto ciclo, linha de base do plano)",
    dias: (c, capacidade) => diasPelaProjecao(sexto.buildTypeInsight({ type: "pool_capacity", areaHa: 1, settings: { poolCapacityM3: capacidade }, series: c.series }), c.series.at(-1)!.at),
  },
  {
    nome: "ritmo das seis últimas leituras (exploração)",
    dias: (c) => {
      const b = inclinacao(c.series, 6);
      return b !== null && b < 0 ? (DIAS_POR_MES * c.series.at(-1)!.value) / -b : null;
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

function casosDe(verdade: Verdade, registros: readonly RegistroReservatorio[], fonte: "lido" | "verdadeiro"): Caso[] {
  const lista: Caso[] = [];
  for (const res of verdade.reservatorios) {
    const regs = registros.filter((r) => r.reservatorio === res.nome && !r.conferenciaApi);
    const pontos: nono.SeriesPoint[] = [];
    res.leituras.forEach((l, j) => {
      const reg = regs.find((x) => x.dia === l.dia);
      const valor = fonte === "verdadeiro" ? (l.volume > 0 ? l.volume : null) : reg?.status === "done" ? reg.valorLido : null;
      if (valor === null) return;
      pontos.push(ponto(l.dia, valor, j, "m³"));
      if (j > 0 && pontos.length >= 2) lista.push({ res, dia: l.dia, series: [...pontos], verdadeDias: l.diasAteEsvaziar, volumeVerdadeiro: l.volume });
    });
  }
  return lista;
}

function avaliar(rotulo: string, verdade: Verdade, registros: readonly RegistroReservatorio[], fonte: "lido" | "verdadeiro", metodos: readonly Metodo[]): Record<string, unknown> {
  const lista = casosDe(verdade, registros, fonte);
  const classes = { ok: 0, warn: 0, bad: 0 };
  for (const c of lista) classes[classeDeDias(c.verdadeDias)]++;
  escrever(`\n[${rotulo}, volume ${fonte}] ${lista.length} previsões de ${verdade.reservatorios.length} reservatórios; situação verdadeira: sem risco ${classes.ok}, atenção ${classes.warn}, crítico ${classes.bad}`);
  const resultado: Record<string, unknown> = {};
  for (const m of metodos) {
    const porRes = new Map<string, { exatos: number[]; crit: { k: number; n: number }; alarme: { k: number; n: number }; certo: { k: number; n: number }; ate30: { k: number; n: number } }>();
    const exatos: number[] = [];
    let limites = 0;
    let perdidas = 0;
    let certasSemData = 0;
    const matriz: Record<Classe, Record<Classe, number>> = { ok: { ok: 0, warn: 0, bad: 0 }, warn: { ok: 0, warn: 0, bad: 0 }, bad: { ok: 0, warn: 0, bad: 0 } };
    for (const c of lista) {
      const u = porRes.get(c.res.nome) ?? { exatos: [], crit: { k: 0, n: 0 }, alarme: { k: 0, n: 0 }, certo: { k: 0, n: 0 }, ate30: { k: 0, n: 0 } };
      porRes.set(c.res.nome, u);
      const previstos = m.dias(c, verdade.capacidade);
      const vc = classeDeDias(c.verdadeDias);
      const pc = classeDeDias(previstos);
      matriz[vc][pc]++;
      u.certo.n++;
      if (vc === pc) u.certo.k++;
      if (vc === "bad") {
        u.crit.n++;
        if (pc === "bad") u.crit.k++;
      }
      if (vc === "ok") {
        u.alarme.n++;
        if (pc !== "ok") u.alarme.k++;
      }
      u.ate30.n++;
      if (c.verdadeDias !== null && previstos !== null) {
        const e = Math.abs(previstos - c.verdadeDias);
        exatos.push(e);
        u.exatos.push(e);
        if (e <= 30) u.ate30.k++;
      } else if (c.verdadeDias !== null) perdidas++;
      // censurada: o erro é de pelo menos (horizonte − previsão), e ela não conta como erro de até 30 dias
      else if (previstos !== null) limites++;
      else {
        certasSemData++;
        u.ate30.k++;
      }
    }
    const unidades = [...porRes.values()];
    const [lo, hi] = bootstrapMedianaUnidades(unidades.map((u) => u.exatos));
    escrever(`  ${m.nome}:`);
    escrever(`    data: exatas ${exatos.length}, mediana ${br(mediana(exatos), 0)} dias (IC por reservatório ${br(lo, 0)}–${br(hi, 0)}); censuradas ${limites}; perdidas ${perdidas}; certas sem data ${certasSemData}; erro de até 30 dias: ${pctU(unidades.map((u) => u.ate30))}`);
    escrever(`    crítico como crítico: ${pctU(unidades.map((u) => u.crit))}; alarme em mês sem risco: ${pctU(unidades.map((u) => u.alarme))}; situação certa: ${pctU(unidades.map((u) => u.certo))}; crítico mostrado sem risco: ${matriz.bad.ok}`);
    escrever(`    matriz (verdade → mostrado, sem risco/atenção/crítico): sem risco ${matriz.ok.ok}/${matriz.ok.warn}/${matriz.ok.bad}; atenção ${matriz.warn.ok}/${matriz.warn.warn}/${matriz.warn.bad}; crítico ${matriz.bad.ok}/${matriz.bad.warn}/${matriz.bad.bad}`);
    const soma = (f: (u: (typeof unidades)[number]) => { k: number; n: number }): { k: number; n: number; ic: [number, number] } => ({
      k: unidades.reduce((s, u) => s + f(u).k, 0),
      n: unidades.reduce((s, u) => s + f(u).n, 0),
      ic: bootstrapRazao(unidades.map(f)),
    });
    resultado[m.nome] = { n: lista.length, exatas: exatos.length, mediana: mediana(exatos), ic: [lo, hi], censuradas: limites, perdidas, certasSemData, critico: soma((u) => u.crit), alarme: soma((u) => u.alarme), certo: soma((u) => u.certo), ate30: soma((u) => u.ate30), criticoSemRisco: matriz.bad.ok, matriz };
  }
  return { classes, metodos: resultado };
}

escrever("\nRESERVATÓRIOS: CÁLCULOS E LINHAS DE BASE (data de esvaziamento e situação dos meses até esvaziar)");
const verdadeE3 = ler<Verdade>("secagem2-verdade.json");
const regsE3 = ler<{ registros: RegistroReservatorio[] }>(`setimo-reservatorios-${DATA_SETIMO}.json`).registros;
const verdadeE7 = ler<Verdade>("nono-reservatorios-verdade.json");
const regsE7 = ler<{ commit: string; registros: RegistroReservatorio[] }>(`nono-reservatorios-${data}.json`);
const doPlano = METODOS.filter((m) => /consumo|ritmo das três|reta/.test(m.nome));
numeros.reservatorios = {
  e3: avaliar("E3, sementes do sétimo ciclo", verdadeE3, regsE3, "lido", METODOS),
  e7: avaliar(`E7, sementes novas (envios do commit ${regsE7.commit})`, verdadeE7, regsE7.registros, "lido", METODOS),
  e3Verdadeiro: avaliar("E3, sementes do sétimo ciclo", verdadeE3, regsE3, "verdadeiro", doPlano),
  e7Verdadeiro: avaliar("E7, sementes novas", verdadeE7, regsE7.registros, "verdadeiro", doPlano),
};

// Quedas espúrias injetadas no reservatório: a verificação só tem a faixa, e a queda passa
escrever("\nQUEDAS ESPÚRIAS INJETADAS NO RESERVATÓRIO (um mês, sem persistir; capacidade configurada, sem consumo)");
{
  const quedas: Record<string, unknown> = {};
  for (const [rotulo, verdade, registros] of [["E3", verdadeE3, regsE3], ["E7", verdadeE7, regsE7.registros]] as const) {
    const series = verdade.reservatorios.map((res) =>
      res.leituras.flatMap((l, j) => {
        const reg = registros.find((r) => r.reservatorio === res.nome && r.dia === l.dia && !r.conferenciaApi);
        return reg?.status === "done" && reg.valorLido !== null ? [ponto(l.dia, reg.valorLido, j, "m³")] : [];
      }),
    );
    const settings = { poolCapacityM3: verdade.capacidade };
    const criticosRes = (serie: readonly nono.SeriesPoint[]): number => {
      const insight = nono.buildTypeInsight({ type: "pool_capacity", areaHa: 1, settings, series: [...serie] });
      return nono.buildAlerts({ name: "R", type: "pool_capacity", insight, settings }).filter((a) => a.level === "bad").length;
    };
    for (const fator of [0.7, 0.5]) {
      let aceita = 0;
      let elegiveis = 0;
      let criticoNovo = 0;
      for (const s of series) {
        s.forEach((_, i) => {
          elegiveis++;
          const injetada = s.map((q, j) => (j === i ? { ...q, value: q.value * fator } : q));
          const tela = nono.screenReadings({ type: "pool_capacity", areaHa: 1, settings, series: injetada });
          if (!tela.suspect.some((x) => x.analysisId === injetada[i]!.analysisId)) aceita++;
          if (criticosRes(injetada.slice(0, i + 1)) > criticosRes(s.slice(0, i + 1))) criticoNovo++;
        });
      }
      escrever(`  ${rotulo}, queda espúria de ${br((1 - fator) * 100, 0)}%: aceita ${pct(aceita, elegiveis)}; alerta crítico novo no mês ${pct(criticoNovo, elegiveis)}`);
      quedas[`${rotulo} ${fator}`] = { aceita, elegiveis, criticoNovo };
    }
  }
  numeros.quedasEspurias = quedas;
}

// E4: projeção dos três meses no E7
escrever("\nE4 NO E7: ERRO ABSOLUTO MEDIANO DA PROJEÇÃO EM 1, 2 E 3 MESES");
{
  const volumeNoDia = (res: Reservatorio, dia: string): number | null => res.diario.find((d) => d.dia === dia)?.volume ?? null;
  const diaDoMes = (dia: string, k: number): string => `${nono.addMonths(dia.slice(0, 7), k)}-15`;
  const erros: Record<string, number[][]> = { "ritmo das três últimas leituras": [[], [], []], "consumo exato": [[], [], []], "reta de todas as leituras": [[], [], []] };
  for (const c of casosDe(verdadeE7, regsE7.registros, "lido")) {
    const monthly = nono.monthlySeries(c.series);
    const ultimo = c.series.at(-1)!.value;
    const prev: Record<string, number[]> = {
      "ritmo das três últimas leituras": nono.forecastMonths(monthly, "pool_capacity", { poolCapacityM3: verdadeE7.capacidade }).map((f) => f.value),
      "consumo exato": [1, 2, 3].map((k) => Math.max(0, ultimo - c.res.c0 * DIAS_POR_MES * k)),
      "reta de todas as leituras": sexto.forecastMonths(monthly).map((f) => f.value),
    };
    for (const [nome, f] of Object.entries(prev)) {
      f.forEach((p, k) => {
        const alvo = volumeNoDia(c.res, diaDoMes(c.dia, k + 1));
        if (alvo !== null) erros[nome]![k]!.push((Math.abs(p - alvo) / verdadeE7.capacidade) * 100);
      });
    }
  }
  for (const [nome, porK] of Object.entries(erros)) escrever(`  reservatórios E7, ${nome}: ${porK.map((xs) => `${br(mediana(xs))}% da capacidade (n = ${xs.length})`).join("; ")}`);
  numeros.e4E7 = Object.fromEntries(Object.entries(erros).map(([k, v]) => [k, v.map((xs) => ({ mediana: mediana(xs), n: xs.length }))]));
  const errosT: Record<string, number[][]> = { "ritmo das três últimas leituras": [[], [], []], "reta de todas as leituras": [[], [], []] };
  for (const regs of grupoNono("E7", "sem alteração")) {
    const validos = regs.filter((r) => r.valorLido !== null && r.basis === "measured");
    validos.forEach((r, j) => {
      if (j === 0) return;
      const series = validos.slice(0, j + 1).map((x, i) => ponto(`${x.mes}-15`, x.valorLido!, i, "árvores"));
      const insight = nono.buildTypeInsight({ type: "eucalyptus_count", areaHa: AREA_HA, settings: {}, series });
      const prev = { "ritmo das três últimas leituras": insight.forecast, "reta de todas as leituras": sexto.forecastMonths(nono.monthlySeries(series)) };
      for (const [nome, f] of Object.entries(prev)) {
        f.forEach((p, k) => {
          const alvo = regs.find((x) => x.mes === nono.addMonths(r.mes, k + 1));
          if (alvo) errosT[nome]![k]!.push((Math.abs(p.value - alvo.vivas) / alvo.vivas) * 100);
        });
      }
    });
  }
  for (const [nome, porK] of Object.entries(errosT)) escrever(`  talhões E7, ${nome}: ${porK.map((xs) => `${br(mediana(xs))}% (n = ${xs.length})`).join("; ")}`);
}

// Viés do volume lido e nível mais alto simulado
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

// Conferência dos envios do sétimo ciclo: as mesmas imagens, reenviadas, dão as mesmas leituras?
{
  const conf = ler<{ commit: string; registros: { experimento: string; cenario?: string; semente?: number; mes?: string; reservatorio?: string; dia?: string; valorLido: number | null }[] }>(`nono-conferencia-${data}.json`);
  let iguais = 0;
  let total = 0;
  for (const r of conf.registros) {
    const original =
      r.experimento === "E2"
        ? registrosE2.find((x) => x.cenario === r.cenario && x.semente === r.semente && x.mes === r.mes)?.valorLido
        : regsE3.find((x) => x.reservatorio === r.reservatorio && x.dia === r.dia && !x.conferenciaApi)?.valorLido;
    total++;
    if ((original ?? null) === r.valorLido) iguais++;
  }
  escrever(`\nCONFERÊNCIA DOS ENVIOS DO SÉTIMO CICLO (imagens de E2 e E3 reenviadas no commit ${conf.commit}): leituras iguais às dos registros do sétimo ciclo em ${iguais} de ${total}`);
  numeros.conferenciaSetimo = { iguais, total, commit: conf.commit };
}

// Conferência em outra latitude: as mesmas imagens de E2 em áreas de mesmo tamanho a -17,75° (e não -17,79°)
{
  const outra = ler<{ registros: { experimento: string; cenario?: string; semente?: number; mes?: string; valorLido: number | null }[] }>(
    `nono-conferencia-outra-latitude-${data}.json`,
  );
  const razoes: number[] = [];
  const amplitudes: number[] = [];
  const mudancas: number[] = [];
  const mudancasTela: number[] = [];
  for (const regs of gruposE2) {
    const ordenados = [...regs].sort((a, b) => a.mes.localeCompare(b.mes));
    const deOutra = ordenados.map(
      (r) => outra.registros.find((x) => x.experimento === "E2" && x.cenario === r.cenario && x.semente === r.semente && x.mes === r.mes)?.valorLido ?? Number.NaN,
    );
    const rs = ordenados.map((r, i) => (deOutra[i]! / r.valorLido! - 1) * 100);
    razoes.push(...rs);
    amplitudes.push(Math.max(...rs) - Math.min(...rs));
    for (let i = 1; i < ordenados.length; i++) {
      const aqui = (ordenados[i]!.valorLido! / ordenados[i - 1]!.valorLido! - 1) * 100;
      const la = (deOutra[i]! / deOutra[i - 1]! - 1) * 100;
      mudancas.push(la - aqui);
      mudancasTela.push(Math.round(la * 10) / 10 - Math.round(aqui * 10) / 10);
    }
  }
  escrever(
    `CONFERÊNCIA EM OUTRA LATITUDE (imagens de E2 em áreas de mesmo tamanho a -17,75°): contagens de ${br(Math.min(...razoes), 2)} a ${br(Math.max(...razoes), 2)}% maiores; ` +
      `amplitude dentro de cada talhão de ${br(Math.min(...amplitudes), 2)} a ${br(Math.max(...amplitudes), 2)} p.p.; mudança da variação mensal: desvio-padrão ` +
      `${br(desvio(mudancas), 3)} p.p. (${br(desvio(mudancasTela), 3)} com a variação arredondada a uma casa, como a tela)`,
  );
  numeros.conferenciaOutraLatitude = {
    razaoMin: Math.min(...razoes), razaoMax: Math.max(...razoes), amplitudeMin: Math.min(...amplitudes), amplitudeMax: Math.max(...amplitudes),
    dpMudanca: desvio(mudancas), dpMudancaTela: desvio(mudancasTela),
  };
}

writeFileSync(`${pasta}nono-resultado-${data}.txt`, linhas.join("\n") + "\n", "utf-8");
writeFileSync(`${pasta}nono-numeros-${data}.json`, JSON.stringify(numeros, null, 1), "utf-8");

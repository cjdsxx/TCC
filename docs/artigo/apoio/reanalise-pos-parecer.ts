/**
 * Reanálise pedida pelo parecer de 5/dez (itens N4 e N5), feita depois dos resultados e por isso fora do
 * pré-registro. Usa os mesmos registros brutos do sétimo ciclo e a plataforma avaliada
 * (insights-setimo-ciclo.ts); não roda nada de novo.
 *
 * - N4: o erro da data de esvaziamento contando as previsões censuradas. Quando o reservatório não esvazia
 *   até 31/12/2027, a data verdadeira é desconhecida, e o erro é pelo menos (horizonte − previsão).
 * - N5: todo alerta crítico que a subcontagem injetada cria no mês dela, e não só os de queda; quando ele
 *   aparece, também por quantos meses seguidos ele continua.
 *
 * Uso, a partir de apps/api:   npx tsx ../../docs/artigo/apoio/reanalise-pos-parecer.ts 2026-12-05
 * Grava reanalise-pos-parecer-AAAA-MM-DD.txt.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import * as setimo from "./insights-setimo-ciclo.js";

const pasta = fileURLToPath(new URL(".", import.meta.url));
const data = process.argv[2];
if (!data) throw new Error("informe a data dos registros: AAAA-MM-DD");
const ler = <T,>(nome: string): T => JSON.parse(readFileSync(pasta + nome, "utf-8")) as T;

const linhas: string[] = [];
const escrever = (texto = ""): void => {
  linhas.push(texto);
  console.log(texto);
};
const br = (x: number, casas = 0): string => x.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });
const mediana = (xs: readonly number[]): number => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};
const DIA_MS = 86_400_000;
const noMeioDia = (dia: string): Date => new Date(`${dia}T12:00:00-03:00`);
const ponto = (dia: string, valor: number, i: number, unidade: string): setimo.SeriesPoint => ({ analysisId: `m${i}`, at: noMeioDia(dia), value: valor, unit: unidade });

// ---------------------------------------------------------------- dados (os mesmos do sétimo ciclo)

interface LeituraVerdade { dia: string; volume: number; diasAteEsvaziar: number | null }
interface Reservatorio { nome: string; c0: number; leituras: LeituraVerdade[] }
interface RegistroReservatorio { reservatorio: string; dia: string; status: string; valorLido: number | null; conferenciaApi?: boolean }
interface RegistroTalhao { cenario: string; semente: number; mes: string; valorLido: number | null; basis: string | null }

const verdadeRes = ler<{ capacidade: number; reservatorios: Reservatorio[] }>("secagem2-verdade.json");
const registrosRes = ler<{ registros: RegistroReservatorio[] }>(`setimo-reservatorios-${data}.json`).registros.filter((r) => !r.conferenciaApi);
const registrosTalhoes = ler<{ registros: RegistroTalhao[] }>(`setimo-talhoes-${data}.json`).registros;
const config = { poolCapacityM3: verdadeRes.capacidade };
const HORIZONTE = "2027-12-31";

escrever(`REANÁLISE PÓS-PARECER (não pré-registrada), sobre os registros do sétimo ciclo de ${data}`);

// ---------------------------------------------------------------- N4: erro da data com censura

escrever("\nN4. ERRO DA DATA DE ESVAZIAMENTO CONTANDO AS PREVISÕES CENSURADAS");
escrever("Categorias de cada previsão: exata (esvaziou e houve previsão); censurada (previu esvaziamento e o reservatório não esvaziou até 31/12/2027:");
escrever("o erro é de pelo menos horizonte − previsão); perdida (esvaziou sem previsão: erro sem limite); certa sem data (nem esvaziou nem houve previsão: erro 0).");

interface Caso { res: Reservatorio; dia: string; series: setimo.SeriesPoint[]; verdadeDias: number | null }
function casos(fonte: "algoritmo" | "perfeito"): Caso[] {
  const lista: Caso[] = [];
  for (const res of verdadeRes.reservatorios) {
    const regs = registrosRes.filter((r) => r.reservatorio === res.nome);
    const pontos: setimo.SeriesPoint[] = [];
    res.leituras.forEach((l, j) => {
      const reg = regs.find((x) => x.dia === l.dia);
      const valor = fonte === "perfeito" ? (l.volume > 0 ? l.volume : null) : reg?.status === "done" ? reg.valorLido : null;
      if (valor === null) return;
      pontos.push(ponto(l.dia, valor, j, "m³"));
      if (j > 0 && pontos.length >= 2) lista.push({ res, dia: l.dia, series: [...pontos], verdadeDias: l.diasAteEsvaziar });
    });
  }
  return lista;
}

const metodos: { nome: string; settings: (res: Reservatorio) => setimo.PlotSettings }[] = [
  { nome: "consumo configurado certo", settings: (res) => ({ ...config, irrigationM3PerDay: res.c0 }) },
  { nome: "três últimos meses", settings: () => config },
];

for (const fonte of ["algoritmo", "perfeito"] as const) {
  const lista = casos(fonte);
  escrever(`\n[volume ${fonte === "algoritmo" ? "lido pelo algoritmo" : "verdadeiro (algoritmo perfeito)"}] ${lista.length} previsões`);
  for (const m of metodos) {
    const exatos: number[] = [];
    const limites: number[] = []; // censuradas: erro de pelo menos este valor
    let perdidas = 0;
    let certasSemData = 0;
    for (const c of lista) {
      const insight = setimo.buildTypeInsight({ type: "pool_capacity", areaHa: 1, settings: m.settings(c.res), series: c.series });
      const chega = insight.projection?.reachesAt ?? null;
      const ultima = c.series.at(-1)!.at;
      const previstos = chega === null ? null : (new Date(chega).getTime() - ultima.getTime()) / DIA_MS;
      if (c.verdadeDias !== null && previstos !== null) exatos.push(Math.abs(previstos - c.verdadeDias));
      else if (c.verdadeDias !== null) perdidas++;
      else if (previstos !== null) limites.push(Math.max(0, (noMeioDia(HORIZONTE).getTime() - ultima.getTime()) / DIA_MS - previstos));
      else certasSemData++;
    }
    const n = lista.length;
    // Mediana sobre todas as previsões: com a censura no limite inferior, e com a censura sem limite
    const comLimite = [...exatos, ...limites, ...Array<number>(perdidas).fill(Infinity), ...Array<number>(certasSemData).fill(0)];
    const semLimite = [...exatos, ...limites.map(() => Infinity), ...Array<number>(perdidas).fill(Infinity), ...Array<number>(certasSemData).fill(0)];
    const acimaCerto = exatos.filter((e) => e > 30).length + perdidas + limites.filter((l) => l > 30).length;
    const indefinidos = limites.filter((l) => l <= 30).length;
    const fmtMed = (x: number): string => (Number.isFinite(x) ? `${br(x)} dias` : "sem limite");
    escrever(
      `  ${m.nome}: exatas ${exatos.length} (mediana ${br(mediana(exatos))} dias), censuradas ${limites.length} (limite inferior mediano ${br(limites.length ? mediana(limites) : Number.NaN)} dias), ` +
        `perdidas ${perdidas}, certas sem data ${certasSemData}`,
    );
    escrever(`    mediana sobre as ${n}: de ${fmtMed(mediana(comLimite))} (censura no limite inferior) a ${fmtMed(mediana(semLimite))} (censura sem limite)`);
    escrever(
      `    erro acima de 30 dias: entre ${acimaCerto}/${n} (${br((100 * acimaCerto) / n)}%) e ${acimaCerto + indefinidos}/${n} (${br((100 * (acimaCerto + indefinidos)) / n)}%); ` +
        `censuradas com limite inferior de até 30 dias, indefinidas: ${indefinidos}`,
    );
    const ateTrinta = n - acimaCerto - indefinidos;
    escrever(`    erro de até 30 dias, certo: ${ateTrinta}/${n} (${br((100 * ateTrinta) / n)}%)`);
  }
}

// ---------------------------------------------------------------- N5: todo alerta crítico da subcontagem

escrever("\nN5. ALERTA CRÍTICO DE QUALQUER TIPO CRIADO PELA SUBCONTAGEM DE 30% NUM MÊS (talhões, regra do sétimo ciclo)");
escrever("Conta o alerta crítico novo no mês da injeção e, quando ele aparece, por quantos meses seguidos continua; só entra o alerta que não existiria sem a injeção.");

const AREA_HA = 1.44;
const porTalhao = new Map<string, RegistroTalhao[]>();
for (const r of registrosTalhoes) porTalhao.set(`${r.cenario}-${r.semente}`, [...(porTalhao.get(`${r.cenario}-${r.semente}`) ?? []), r]);
const seriesTalhoes = [...porTalhao.values()].map((regs) =>
  regs.filter((r) => r.valorLido !== null && r.basis === "measured").map((r, i) => ponto(`${r.mes}-15`, r.valorLido!, i, "árvores")),
);
/**
 * Tipos de alerta crítico na tela com a série vista até o mês `ate`: "queda" (variação, a confirmar e
 * confirmada, o que o C7 contava) e "falhas" (falhas de plantio). Um tipo que já existia sem a injeção
 * não conta como novo, como na contagem corrigida do C7 (desvio 2 do pré-registro).
 */
const criticos = (serie: readonly setimo.SeriesPoint[], ate: number): string[] => {
  const insight = setimo.buildTypeInsight({ type: "eucalyptus_count", areaHa: AREA_HA, settings: {}, series: serie.slice(0, ate + 1) });
  const mensagens = setimo.buildAlerts({ name: "T", type: "eucalyptus_count", insight, settings: {} }).filter((a) => a.level === "bad").map((a) => a.message);
  return [...new Set(mensagens.map((m) => (/falhas de plantio/.test(m) ? "falhas" : /perdeu|caiu/.test(m) ? "queda" : `outro: ${m}`)))];
};

let elegiveis = 0;
let noMes = 0;
let noMesDeQueda = 0;
let noMesDeFalhas = 0;
let noMesNoPrimeiroMes = 0;
let noMesSeguinte = 0;
const duracoes: number[] = [];
for (const s of seriesTalhoes) {
  const basais = new Set(setimo.screenReadings({ type: "eucalyptus_count", areaHa: AREA_HA, settings: {}, series: s }).suspect.map((x) => x.analysisId));
  s.forEach((p, i) => {
    if (basais.has(p.analysisId)) return;
    elegiveis++;
    const injetada = s.map((q, j) => (j === i ? { ...q, value: q.value * 0.7 } : q));
    const novos = (ate: number): string[] => {
      const sem = new Set(criticos(s, ate));
      return criticos(injetada, ate).filter((m) => !sem.has(m));
    };
    const doMes = novos(i);
    if (doMes.length === 0) return;
    noMes++;
    if (doMes.includes("queda")) noMesDeQueda++;
    if (doMes.includes("falhas")) noMesDeFalhas++;
    if (i === 0) noMesNoPrimeiroMes++;
    let meses = 1;
    for (let k = i + 1; k < s.length && novos(k).length > 0; k++) meses++;
    if (meses > 1) noMesSeguinte++;
    duracoes.push(meses);
  });
}
escrever(`  leituras elegíveis: ${elegiveis}`);
escrever(`  com alerta crítico novo no mês da injeção: ${noMes} (de queda: ${noMesDeQueda}; de falhas de plantio: ${noMesDeFalhas}; com a injeção na primeira leitura: ${noMesNoPrimeiroMes})`);
escrever(`  com o alerta crítico ainda no mês seguinte: ${noMesSeguinte}; meses com o alerta, de ${duracoes.length ? Math.min(...duracoes) : 0} a ${duracoes.length ? Math.max(...duracoes) : 0}`);

writeFileSync(`${pasta}reanalise-pos-parecer-${data}.txt`, linhas.join("\n") + "\n", "utf-8");

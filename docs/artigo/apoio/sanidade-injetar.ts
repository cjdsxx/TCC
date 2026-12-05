/**
 * Injeta erros nas leituras reais dos dois experimentos e mede o que a sanidade mensal barra.
 *
 * As séries são as que os algoritmos devolveram em desfalque-rodar.py (cinco talhões, contagem) e
 * secagem-rodar.py (quatro reservatórios, volume). Cada erro entra num mês por vez, em cada série, e
 * a função da plataforma (screenReadings, apps/api/src/insights.ts) diz se aquela leitura foi barrada.
 * Quedas verdadeiras entram como controle: a sanidade não pode barrá-las.
 *
 * Uso, a partir de apps/api:   npx tsx ../../docs/artigo/apoio/sanidade-injetar.ts
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { screenReadings, type PlotSettings, type SeriesPoint } from "../../../apps/api/src/insights.js";

const pasta = fileURLToPath(new URL(".", import.meta.url));
const ler = <T,>(nome: string): T => JSON.parse(readFileSync(pasta + nome, "utf-8")) as T;

interface Talhao { readonly semente: number; readonly mes: string; readonly contadas: number }
interface Reservatorio { readonly reservatorio: string; readonly dia: string; readonly consumo: { readonly volumeLido: number } }

const AREA_HA = 1.44; // 120 x 120 m
const CAPACIDADE = ler<{ meses: { capacidade: number }[] }>("secagem-verdade.json").meses[0]!.capacidade;

function serie(valores: readonly number[], meses: readonly string[], unidade: string): SeriesPoint[] {
  return valores.map((value, i) => ({ analysisId: `m${i}`, at: new Date(`${meses[i]!.slice(0, 7)}-15T15:00:00Z`), value, unit: unidade }));
}

const porChave = <T,>(itens: readonly T[], chave: (t: T) => string): Map<string, T[]> => {
  const m = new Map<string, T[]>();
  for (const i of itens) m.set(chave(i), [...(m.get(chave(i)) ?? []), i]);
  return m;
};

const talhoes = [...porChave(ler<Talhao[]>("desfalque-registros-2026-12-04.json"), (r) => String(r.semente)).values()].map((rs) =>
  serie(rs.map((r) => r.contadas), rs.map((r) => r.mes), "árvores"),
);
const reservatorios = [...porChave(ler<Reservatorio[]>("secagem-registros-2026-12-04.json"), (r) => r.reservatorio).values()].map((rs) =>
  serie(rs.map((r) => r.consumo.volumeLido), rs.map((r) => r.dia), "m³"),
);

interface Caso { readonly tipo: string; readonly settings: PlotSettings; readonly series: readonly SeriesPoint[][] }
const casos: readonly Caso[] = [
  { tipo: "eucalyptus_count", settings: {}, series: talhoes },
  { tipo: "pool_capacity", settings: { poolCapacityM3: CAPACIDADE }, series: reservatorios },
  { tipo: "pool_capacity", settings: {}, series: reservatorios },
];
/** [nome, erro aplicado ao valor, é erro?, persiste nos meses seguintes?] */
const ERROS: Record<string, readonly [string, (v: number) => number, boolean, boolean][]> = {
  eucalyptus_count: [
    ["contagem dobrada (x2)", (v) => v * 2, true, false],
    ["contagem 20% maior", (v) => v * 1.2, true, false],
    ["contagem 10% maior", (v) => v * 1.1, true, false],
    ["contagem 4% maior", (v) => v * 1.04, true, false],
    ["valor negativo", (v) => -v, true, false],
    ["subcontagem de 30% num mês só (nuvem, sombra)", (v) => v * 0.7, true, false],
    ["controle: perda verdadeira de 30%, que persiste", (v) => v * 0.7, false, true],
  ],
  pool_capacity: [
    ["unidade trocada (x1000, litros)", (v) => v * 1000, true, false],
    ["volume 50% maior", (v) => v * 1.5, true, false],
    ["valor negativo", (v) => -v, true, false],
    ["controle: queda verdadeira de 50%, que persiste", (v) => v * 0.5, false, true],
    ["controle: reservatório vazio, que persiste", () => 0, false, true],
  ],
};

const naoInjetadasBarradas = (c: Caso): number =>
  c.series.reduce((n, s) => n + screenReadings({ type: c.tipo, areaHa: AREA_HA, settings: c.settings, series: s }).suspect.length, 0);

for (const caso of casos) {
  const total = caso.series.reduce((n, s) => n + s.length, 0);
  const rotulo = `${caso.tipo === "eucalyptus_count" ? "talhão" : "reservatório"}${caso.tipo === "pool_capacity" ? (caso.settings.poolCapacityM3 ? ", com capacidade configurada" : ", sem capacidade configurada") : ""}`;
  console.log(`\n[${rotulo}] ${caso.series.length} séries reais, ${total} leituras; leituras reais barradas sem injeção: ${naoInjetadasBarradas(caso)}`);
  for (const [nome, injetar, ehErro, persiste] of ERROS[caso.tipo]!) {
    let barradas = 0;
    let elegiveis = 0; // leituras que a sanidade ainda não barrava sem a injeção
    let colaterais = 0; // leitura boa barrada por causa da injetada
    for (const s of caso.series) {
      const basais = new Set(screenReadings({ type: caso.tipo, areaHa: AREA_HA, settings: caso.settings, series: s }).suspect.map((x) => x.analysisId));
      s.forEach((p, i) => {
        if (basais.has(p.analysisId)) return;
        elegiveis++;
        const injetada = s.map((q, j) => (j === i || (persiste && j > i) ? { ...q, value: injetar(q.value) } : q));
        const suspeitas = screenReadings({ type: caso.tipo, areaHa: AREA_HA, settings: caso.settings, series: injetada }).suspect.map((x) => x.analysisId);
        if (suspeitas.includes(p.analysisId)) barradas++;
        colaterais += suspeitas.filter((id) => id !== p.analysisId && !basais.has(id)).length;
      });
    }
    const efeito = ehErro ? `barrada em ${barradas} de ${elegiveis}` : `barrada em ${barradas} de ${elegiveis} (deveria ser 0)`;
    console.log(`  ${nome}: ${efeito}; leituras boas barradas por tabela: ${colaterais}`);
  }
}

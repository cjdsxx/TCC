import { randomUUID } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

import type pg from "pg";
import sharp from "sharp";
import { z } from "zod";

import type { AnalysisResult } from "./adapters.js";
import { migrate, pool } from "./db.js";
import { env } from "./env.js";
import { addMonths, monthKey, type PlotSettings } from "./insights.js";

const DAY_MS = 86_400_000;
/** 8 leituras mensais terminando no mês atual (hoje: março a outubro de 2026). */
const MONTHS = 8;
/** 10h em America/Sao_Paulo (UTC−3, sem horário de verão desde 2019). */
const READING_HOUR_UTC = 13;
const shouldReset = process.argv.includes("--reset");
/** `--hoje=AAAA-MM-DD` gera as séries como se o seed rodasse nesse dia: repõe os meses de uma demonstração anterior. */
const todayArg = process.argv.find((arg) => arg.startsWith("--hoje="))?.slice("--hoje=".length);

function seedNow(): Date {
  if (todayArg === undefined) return new Date();
  // 15h UTC é meio-dia em America/Sao_Paulo: o dia pedido é o mesmo nos dois fusos
  return new Date(`${z.iso.date().parse(todayArg)}T15:00:00Z`);
}

type PlotKind = "eucalyptus" | "reservoir";

interface SeedPlot {
  readonly name: string;
  readonly kind: PlotKind;
  readonly center: readonly [number, number]; // [lng, lat]
  readonly halfSizeM: readonly [number, number]; // meia largura leste-oeste e norte-sul, em metros
  /** Contorno traçado sobre a imagem ([lng, lat], anel fechado); quando existe, vale no lugar do retângulo. */
  readonly ring?: readonly (readonly [number, number])[];
  readonly settings: PlotSettings;
  readonly color: string;
  /** Um valor por mês, do mais antigo ao mais recente (`MONTHS` itens). */
  readonly values: (areaHa: number) => readonly number[];
}

const ANALYSIS_BY_KIND: Readonly<Record<PlotKind, { type: string; metric: string; unit: string }>> = {
  eucalyptus: { type: "eucalyptus_count", metric: "tree_count", unit: "árvores" },
  reservoir: { type: "pool_capacity", metric: "volume_m3", unit: "m³" },
};

/** Contagem mensal: densidade `treesPerHa` × área × fator do mês. */
function eucalyptusValues(treesPerHa: number, factors: readonly number[]): (areaHa: number) => readonly number[] {
  return (areaHa) => factors.map((factor) => Math.round(treesPerHa * areaHa * factor));
}

/** Volume mensal em % da capacidade. */
function reservoirValues(capacityM3: number, pctByMonth: readonly number[]): () => readonly number[] {
  return () => pctByMonth.map((pct) => Math.round((capacityM3 * pct) / 100));
}

/** Borda do reservatório real, traçada sobre o mosaico cerca de um metro para fora da linha d'água. */
const SEDE_RING: readonly (readonly [number, number])[] = [
  [-42.866528, -17.799998], [-42.866498, -17.799913], [-42.86639, -17.799842], [-42.866006, -17.799835],
  [-42.865291, -17.799845], [-42.865183, -17.799876], [-42.86509, -17.799927], [-42.865031, -17.800015],
  [-42.865026, -17.800237], [-42.865055, -17.800313], [-42.865115, -17.800363], [-42.865648, -17.800426],
  [-42.866185, -17.800485], [-42.866313, -17.800477], [-42.866414, -17.800431], [-42.866465, -17.800359],
  [-42.866524, -17.800109], [-42.866528, -17.799998],
];

// Fazenda ao norte de Itamarandiba (MG), ao longo da MG-214, perto de [-17.79, -42.84].
// Reservatórios: seca até outubro e recarga em novembro. Consumo diário ≈ queda mensal
// da seca / 30. Desde o oitavo ciclo, os meses até esvaziar seguem as três últimas leituras, que incluem a
// recarga: a autonomia (pelo consumo, só informativa) e o esvaziamento (pelas leituras) podem divergir.
const SEED_PLOTS: readonly SeedPlot[] = [
  {
    name: "Talhão 12",
    kind: "eucalyptus",
    center: [-42.835, -17.785],
    halfSizeM: [200, 125], // 400 × 250 m = 10 ha
    settings: { expectedTreesPerHa: 1667 },
    color: "#2f6b3a",
    values: eucalyptusValues(1550, [0.99, 0.992, 0.995, 0.997, 1.0, 1.003, 1.005, 1.008]), // falhas ~7%: ok; leve ganho
  },
  {
    name: "Talhão 7",
    kind: "eucalyptus",
    center: [-42.856, -17.801],
    halfSizeM: [250, 140], // 500 × 280 m = 14 ha
    settings: { expectedTreesPerHa: 1667 },
    color: "#3f7a2a",
    values: eucalyptusValues(1350, [1.0, 1.0, 1.005, 1.005, 1.01, 1.01, 1.01, 0.9797]), // falhas ~19%: atenção; −3% no último mês: alerta
  },
  {
    // Único reservatório de demonstração sobre um reservatório que existe (17,8000° S, 42,8658° W): uma
    // "Nova leitura" nele roda o algoritmo de volume numa lâmina d'água de verdade. Os outros três são
    // retângulos sobre terra. Capacidade = volume do tronco de pirâmide do algoritmo com a lâmina na borda
    // (10.090 m² nos pixels da captura), 3,5 m de profundidade e talude 1: cerca de 32.900 m³.
    name: "Reservatório Sede",
    kind: "reservoir",
    center: [-42.865777, -17.80016],
    halfSizeM: [80, 36],
    ring: SEDE_RING,
    settings: { poolCapacityM3: 32900, irrigationM3PerDay: 65, poolMaxDepthM: 3.5, poolSlopeHV: 1 },
    color: "#2f5f8b",
    values: reservoirValues(32900, [88, 90, 84, 78, 72, 66, 60, 70]), // ok
  },
  {
    name: "Reservatório Pivô 2",
    kind: "reservoir",
    center: [-42.824, -17.774],
    halfSizeM: [50, 40], // 0,8 ha
    settings: { poolCapacityM3: 8000, irrigationM3PerDay: 15 },
    color: "#2f6f9b",
    values: reservoirValues(8000, [92, 90, 85, 80, 75, 70, 65, 78]), // ok
  },
  {
    name: "Reservatório Baixada",
    kind: "reservoir",
    center: [-42.866, -17.812],
    halfSizeM: [90, 70], // 2,5 ha
    settings: { poolCapacityM3: 15000, irrigationM3PerDay: 40 },
    color: "#3a5a7b",
    values: reservoirValues(15000, [70, 72, 64, 56, 48, 40, 32, 42]), // atenção (nível 42%)
  },
  {
    name: "Reservatório Córrego Fundo",
    kind: "reservoir",
    center: [-42.873, -17.794],
    halfSizeM: [40, 38], // 0,6 ha
    settings: { poolCapacityM3: 6000, irrigationM3PerDay: 35 },
    color: "#4a6a8b",
    values: reservoirValues(6000, [95, 97, 80, 62, 45, 27, 10, 16]), // crítico pelo nível (16%); pode esvaziar em menos de 3 meses no ritmo (2,9)
  },
];

/** Apaga todas as análises (com e sem área), as áreas e as imagens em disco. */
async function resetAll(): Promise<void> {
  const { rows } = await pool.query<{ image_path: string }>(`SELECT image_path FROM analyses`);
  await pool.query(`DELETE FROM analyses; DELETE FROM plots;`);
  await Promise.all(rows.map((row) => rm(row.image_path, { force: true })));
  console.log(`[seed] reset: ${rows.length} análises e suas imagens apagadas, áreas removidas`);
}

// ponytail: só fim de semana; feriado no último dia do mês cai num dia não útil. Trocar por calendário se importar.
/** Último dia útil do mês (YYYY-MM) às 10h locais. */
function lastBusinessDayAt10(month: string): Date {
  const [year, mon] = month.split("-").map(Number) as [number, number];
  const date = new Date(Date.UTC(year, mon, 0, READING_HOUR_UTC)); // dia 0 do mês seguinte = último dia deste
  while (date.getUTCDay() === 0 || date.getUTCDay() === 6) date.setTime(date.getTime() - DAY_MS);
  return date;
}

/** Datas das leituras: último dia útil de cada um dos últimos `MONTHS` meses; o mês atual usa hoje se ainda não chegou lá. */
function readingDates(now: Date): Date[] {
  const current = monthKey(now);
  return Array.from({ length: MONTHS }, (_, i) => {
    const month = addMonths(current, i - (MONTHS - 1));
    const at = lastBusinessDayAt10(month);
    return at.getTime() > now.getTime() ? now : at;
  });
}

const METERS_PER_DEG_LAT = 111_320;

/** Retângulo alinhado aos eixos; converte metros em graus pela latitude do centro. */
function rectanglePolygon([lng, lat]: readonly [number, number], [halfEastM, halfNorthM]: readonly [number, number]): string {
  const dLng = halfEastM / (METERS_PER_DEG_LAT * Math.cos((lat * Math.PI) / 180));
  const dLat = halfNorthM / METERS_PER_DEG_LAT;
  const ring = [
    [lng - dLng, lat - dLat],
    [lng + dLng, lat - dLat],
    [lng + dLng, lat + dLat],
    [lng - dLng, lat + dLat],
    [lng - dLng, lat - dLat],
  ];
  return JSON.stringify({ type: "Polygon", coordinates: [ring] });
}

function seedGeometry(seed: SeedPlot): string {
  return seed.ring ? JSON.stringify({ type: "Polygon", coordinates: [seed.ring] }) : rectanglePolygon(seed.center, seed.halfSizeM);
}

async function seedPlot(seed: SeedPlot, uploadDir: string, dates: readonly Date[]): Promise<void> {
  const existing = await pool.query(`SELECT 1 FROM plots WHERE name = $1`, [seed.name]);
  if (existing.rows.length > 0) {
    // Restaura as configurações padrão: sessões de avaliação (tarefa 3 do roteiro) as alteram
    await pool.query(`UPDATE plots SET settings = $2::jsonb WHERE name = $1`, [seed.name, JSON.stringify(seed.settings)]);
    console.log(`[seed] "${seed.name}" já existe, configurações restauradas`);
    return;
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await insertPlotWithAnalyses(client, seed, uploadDir, dates);
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

async function insertPlotWithAnalyses(client: pg.PoolClient, seed: SeedPlot, uploadDir: string, dates: readonly Date[]): Promise<void> {
  const inserted = await client.query<{ id: string; area_ha: number }>(
    `INSERT INTO plots (name, kind, geom, settings)
     VALUES ($1, $2, ST_SetSRID(ST_GeomFromGeoJSON($3), 4326), $4)
     RETURNING id, ST_Area(geom::geography) / 10000 AS area_ha`,
    [seed.name, seed.kind, seedGeometry(seed), JSON.stringify(seed.settings)],
  );
  const plot = inserted.rows[0]!;
  const areaHa = Number(plot.area_ha);
  const png = await sharp({ create: { width: 256, height: 256, channels: 3, background: seed.color } })
    .png()
    .toBuffer();

  const analysis = ANALYSIS_BY_KIND[seed.kind];
  const values = seed.values(areaHa);
  if (values.length !== dates.length) throw new Error(`[seed] "${seed.name}": ${values.length} valores para ${dates.length} meses`);
  for (const [i, value] of values.entries()) {
    const imagePath = join(uploadDir, `${randomUUID()}.png`);
    await writeFile(imagePath, png);
    const result: AnalysisResult = {
      summary: { metric: analysis.metric, value, unit: analysis.unit },
      detections: [],
    };
    await client.query(
      `INSERT INTO analyses (type, status, plot_id, image_path, params, result, created_at, started_at, finished_at)
       VALUES ($1, 'done', $2, $3, $4, $5, $6::timestamptz, $6::timestamptz + interval '2 seconds', $6::timestamptz + interval '40 seconds')`,
      [analysis.type, plot.id, imagePath, JSON.stringify({ areaHa }), result, dates[i]],
    );
  }
  console.log(`[seed] "${seed.name}" (${areaHa.toFixed(2)} ha): ${values.length} leituras mensais`);
}

const uploadDir = resolve(env.UPLOAD_DIR);
await mkdir(uploadDir, { recursive: true });
await migrate();
if (shouldReset) await resetAll();
const dates = readingDates(seedNow());
console.log(`[seed] leituras em ${dates.map((d) => d.toISOString().slice(0, 10)).join(", ")}`);
for (const seed of SEED_PLOTS) {
  await seedPlot(seed, uploadDir, dates);
}
await pool.end();

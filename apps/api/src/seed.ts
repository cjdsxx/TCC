import { randomUUID } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

import type pg from "pg";
import sharp from "sharp";

import type { AnalysisResult } from "./adapters.js";
import { migrate, pool } from "./db.js";
import { env } from "./env.js";
import type { PlotSettings } from "./insights.js";

const WEEK_MS = 7 * 86_400_000;
const shouldReset = process.argv.includes("--reset");

type PlotKind = "eucalyptus" | "reservoir";

interface SeedPoint {
  readonly weeksAgo: number;
  readonly value: number;
}

interface SeedPlot {
  readonly name: string;
  readonly kind: PlotKind;
  readonly center: readonly [number, number]; // [lng, lat]
  readonly halfSizeM: readonly [number, number]; // meia largura leste-oeste e norte-sul, em metros
  readonly settings: PlotSettings;
  readonly color: string;
  readonly points: (areaHa: number) => readonly SeedPoint[];
}

const ANALYSIS_BY_KIND: Readonly<Record<PlotKind, { type: string; metric: string; unit: string }>> = {
  eucalyptus: { type: "eucalyptus_count", metric: "tree_count", unit: "árvores" },
  reservoir: { type: "pool_capacity", metric: "volume_m3", unit: "m³" },
};

/** 5 contagens em 10 semanas, densidade em torno de `treesPerHa` com variação de ±2%. */
function eucalyptusPoints(treesPerHa: number): (areaHa: number) => readonly SeedPoint[] {
  const samples = [
    { weeksAgo: 10, factor: 0.985 },
    { weeksAgo: 8, factor: 1.01 },
    { weeksAgo: 5, factor: 0.995 },
    { weeksAgo: 3, factor: 1.02 },
    { weeksAgo: 1, factor: 1.0 },
  ];
  return (areaHa) => samples.map(({ weeksAgo, factor }) => ({ weeksAgo, value: Math.round(treesPerHa * areaHa * factor) }));
}

/** 11 leituras semanais (10 semanas até hoje) em % da capacidade: cai pela irrigação, sobe nas recargas de chuva. */
function reservoirPoints(capacityM3: number, pctByWeek: readonly number[]): () => readonly SeedPoint[] {
  return () => pctByWeek.map((pct, i) => ({ weeksAgo: pctByWeek.length - 1 - i, value: Math.round((capacityM3 * pct) / 100) }));
}

// Fazenda ao norte de Itamarandiba (MG), ao longo da MG-214, perto de [-17.79, -42.84]. Consumo diário ≈ queda semanal / 7, para autonomia e tendência concordarem.
const SEED_PLOTS: readonly SeedPlot[] = [
  {
    name: "Talhão 12",
    kind: "eucalyptus",
    center: [-42.835, -17.785],
    halfSizeM: [200, 125], // 400 × 250 m = 10 ha
    settings: { expectedTreesPerHa: 1667 },
    color: "#2f6b3a",
    points: eucalyptusPoints(1550), // falhas ~7%: ok
  },
  {
    name: "Talhão 7",
    kind: "eucalyptus",
    center: [-42.856, -17.801],
    halfSizeM: [250, 140], // 500 × 280 m = 14 ha
    settings: { expectedTreesPerHa: 1667 },
    color: "#3f7a2a",
    points: eucalyptusPoints(1350), // falhas ~19%: atenção
  },
  {
    name: "Reservatório Sede",
    kind: "reservoir",
    center: [-42.843, -17.793],
    halfSizeM: [60, 50], // 1,2 ha
    settings: { poolCapacityM3: 12000, irrigationM3PerDay: 100 },
    color: "#2f5f8b",
    points: reservoirPoints(12000, [86, 80, 74, 68, 83, 77, 71, 65, 74, 68, 62]), // ok
  },
  {
    name: "Reservatório Pivô 2",
    kind: "reservoir",
    center: [-42.824, -17.774],
    halfSizeM: [50, 40], // 0,8 ha
    settings: { poolCapacityM3: 8000, irrigationM3PerDay: 80 },
    color: "#2f6f9b",
    points: reservoirPoints(8000, [90, 83, 76, 84, 77, 70, 82, 75, 68, 78, 71]), // ok, 3 recargas
  },
  {
    name: "Reservatório Baixada",
    kind: "reservoir",
    center: [-42.866, -17.812],
    halfSizeM: [90, 70], // 2,5 ha
    settings: { poolCapacityM3: 15000, irrigationM3PerDay: 150 },
    color: "#3a5a7b",
    points: reservoirPoints(15000, [75, 68, 61, 54, 62, 55, 48, 41, 52, 45, 38]), // atenção
  },
  {
    name: "Reservatório Córrego Fundo",
    kind: "reservoir",
    center: [-42.873, -17.794],
    halfSizeM: [40, 38], // 0,6 ha
    settings: { poolCapacityM3: 6000, irrigationM3PerDay: 80 },
    color: "#4a6a8b",
    points: reservoirPoints(6000, [60, 51, 42, 33, 48, 39, 30, 21, 34, 25, 16]), // crítico
  },
];

/** Apaga todas as análises (com e sem área), as áreas e as imagens em disco. */
async function resetAll(): Promise<void> {
  const { rows } = await pool.query<{ image_path: string }>(`SELECT image_path FROM analyses`);
  await pool.query(`DELETE FROM analyses; DELETE FROM plots;`);
  await Promise.all(rows.map((row) => rm(row.image_path, { force: true })));
  console.log(`[seed] reset: ${rows.length} análises e suas imagens apagadas, áreas removidas`);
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

async function seedPlot(seed: SeedPlot, uploadDir: string, now: Date): Promise<void> {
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
    await insertPlotWithAnalyses(client, seed, uploadDir, now);
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

async function insertPlotWithAnalyses(client: pg.PoolClient, seed: SeedPlot, uploadDir: string, now: Date): Promise<void> {
  const inserted = await client.query<{ id: string; area_ha: number }>(
    `INSERT INTO plots (name, kind, geom, settings)
     VALUES ($1, $2, ST_SetSRID(ST_GeomFromGeoJSON($3), 4326), $4)
     RETURNING id, ST_Area(geom::geography) / 10000 AS area_ha`,
    [seed.name, seed.kind, rectanglePolygon(seed.center, seed.halfSizeM), JSON.stringify(seed.settings)],
  );
  const plot = inserted.rows[0]!;
  const areaHa = Number(plot.area_ha);
  const png = await sharp({ create: { width: 256, height: 256, channels: 3, background: seed.color } })
    .png()
    .toBuffer();

  const analysis = ANALYSIS_BY_KIND[seed.kind];
  for (const point of seed.points(areaHa)) {
    const imagePath = join(uploadDir, `${randomUUID()}.png`);
    await writeFile(imagePath, png);
    const createdAt = new Date(now.getTime() - point.weeksAgo * WEEK_MS);
    const result: AnalysisResult = {
      summary: { metric: analysis.metric, value: point.value, unit: analysis.unit },
      detections: [],
    };
    await client.query(
      `INSERT INTO analyses (type, status, plot_id, image_path, params, result, created_at, started_at, finished_at)
       VALUES ($1, 'done', $2, $3, $4, $5, $6::timestamptz, $6::timestamptz + interval '2 seconds', $6::timestamptz + interval '40 seconds')`,
      [analysis.type, plot.id, imagePath, JSON.stringify({ areaHa }), result, createdAt],
    );
  }
  console.log(`[seed] "${seed.name}" (${areaHa.toFixed(2)} ha): ${seed.points(areaHa).length} análises`);
}

const uploadDir = resolve(env.UPLOAD_DIR);
await mkdir(uploadDir, { recursive: true });
await migrate();
if (shouldReset) await resetAll();
const now = new Date();
for (const seed of SEED_PLOTS) {
  await seedPlot(seed, uploadDir, now);
}
await pool.end();

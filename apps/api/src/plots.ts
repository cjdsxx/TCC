import { randomUUID } from "node:crypto";
import { rm, writeFile } from "node:fs/promises";
import { join } from "node:path";

import type { FastifyInstance } from "fastify";
import { z } from "zod";

import type { AdapterRegistry } from "./adapters.js";
import { pool, toDto, type AnalysisRow } from "./db.js";
import {
  buildAlerts,
  buildTypeInsight,
  compareAlerts,
  plotSettingsSchema,
  refillEvents,
  screenReadings,
  seriesByType,
  type DoneAnalysis,
  type PlotAlert,
  type PlotSettings,
  type TypeInsight,
} from "./insights.js";
import { CaptureError, captureBbox, type Bbox, type TileFetcher } from "./tiles.js";
import { WeatherError, buildWeather, fetchDailyRain } from "./weather.js";

const CAPTURE_ZOOM = 18; // ~0,6 m/px: copa de eucalipto (4 a 6 m) vira 7 a 10 px

const positionSchema = z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]);
const polygonSchema = z.object({
  type: z.literal("Polygon"),
  coordinates: z.array(z.array(positionSchema).min(3)).min(1),
});
export const plotKindSchema = z.enum(["eucalyptus", "reservoir"]);
type PlotKind = z.infer<typeof plotKindSchema>;
/** Único tipo de análise aceito por tipo de área. */
export const ANALYSIS_TYPE_BY_KIND: Readonly<Record<PlotKind, string>> = {
  eucalyptus: "eucalyptus_count",
  reservoir: "pool_capacity",
};
const createPlotSchema = z.object({
  name: z.string().trim().min(1).max(120),
  kind: plotKindSchema,
  geometry: polygonSchema,
});
const analyzePlotSchema = z.object({ type: z.string().min(1) });
const idParamSchema = z.object({ id: z.uuid() });

/**
 * O que a plataforma envia ao adaptador, no campo `params`, em toda análise de uma área: as
 * configurações da área e os dados da imagem. Descrito em contracts/adapter.openapi.yaml (AnalyzeParams).
 */
const analyzeParamsSchema = plotSettingsSchema.extend({
  metersPerPixel: z.number().positive(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  areaHa: z.number().nonnegative(),
  bbox: z.object({ west: z.number(), south: z.number(), east: z.number(), north: z.number() }),
  /** Contorno da área em [lng, lat], para adaptadores que analisam só dentro dela. */
  polygon: z.array(positionSchema).min(3),
  /** Só na captura por satélite: quanto ela levou. */
  captureMs: z.number().nonnegative().optional(),
});
export type AnalyzeParams = z.infer<typeof analyzeParamsSchema>;

export interface AnalysisArea {
  readonly kind: PlotKind;
  readonly bbox: Bbox;
  readonly areaHa: number;
  readonly polygon: AnalyzeParams["polygon"];
  readonly settings: PlotSettings;
}

interface AnalysisImage {
  readonly metersPerPixel: number;
  readonly width: number;
  readonly height: number;
  readonly captureMs?: number;
}

/** A área como a análise precisa dela, ou `null` se não existe. */
export async function loadAnalysisArea(plotId: string): Promise<AnalysisArea | null> {
  const { rows } = await pool.query<Bbox & { area_ha: number; kind: string; settings: unknown; geometry: string }>(
    `SELECT ST_XMin(geom) AS west, ST_YMin(geom) AS south, ST_XMax(geom) AS east, ST_YMax(geom) AS north,
            ST_Area(geom::geography) / 10000 AS area_ha, kind, settings, ST_AsGeoJSON(geom) AS geometry
     FROM plots WHERE id = $1`,
    [plotId],
  );
  const row = rows[0];
  if (!row) return null;
  return {
    kind: plotKindSchema.parse(row.kind),
    bbox: { west: row.west, south: row.south, east: row.east, north: row.north },
    areaHa: Number(row.area_ha),
    polygon: polygonSchema.parse(JSON.parse(row.geometry)).coordinates[0]!,
    settings: plotSettingsSchema.parse(row.settings ?? {}),
  };
}

/** Os mesmos parâmetros para a imagem capturada e para a imagem que o usuário envia. */
export function buildAnalyzeParams(area: AnalysisArea, image: AnalysisImage): AnalyzeParams {
  return analyzeParamsSchema.parse({ ...area.settings, ...image, areaHa: area.areaHa, bbox: area.bbox, polygon: area.polygon });
}

interface PlotRow {
  readonly id: string;
  readonly name: string;
  readonly kind: string;
  readonly geometry: string;
  readonly area_ha: number;
  readonly settings: unknown;
  readonly created_at: Date;
}

interface PlotDto {
  readonly id: string;
  readonly name: string;
  readonly kind: PlotKind;
  readonly geometry: z.infer<typeof polygonSchema>;
  readonly areaHa: number;
  readonly settings: PlotSettings;
  readonly createdAt: string;
}

interface PlotInsightsDto {
  readonly plotId: string;
  readonly name: string;
  readonly areaHa: number;
  readonly settings: PlotSettings;
  readonly byType: Record<string, TypeInsight>;
  readonly alerts: readonly PlotAlert[];
}

const PLOT_SELECT = `id, name, kind, ST_AsGeoJSON(geom) AS geometry, ST_Area(geom::geography) / 10000 AS area_ha, settings, created_at`;

function toPlotDto(row: PlotRow): PlotDto {
  return {
    id: row.id,
    name: row.name,
    kind: plotKindSchema.parse(row.kind),
    geometry: polygonSchema.parse(JSON.parse(row.geometry)),
    areaHa: Number(row.area_ha),
    settings: plotSettingsSchema.parse(row.settings),
    createdAt: row.created_at.toISOString(),
  };
}

function buildPlotInsights(plot: PlotDto, rows: readonly DoneAnalysis[]): PlotInsightsDto {
  const byType: Record<string, TypeInsight> = {};
  const alerts: PlotAlert[] = [];
  for (const [type, { series, latestReference }] of seriesByType(rows)) {
    const insight = buildTypeInsight({ type, areaHa: plot.areaHa, settings: plot.settings, series, latestReference });
    byType[type] = insight;
    alerts.push(...buildAlerts({ name: plot.name, type, insight, settings: plot.settings }));
  }
  alerts.sort(compareAlerts);
  return { plotId: plot.id, name: plot.name, areaHa: plot.areaHa, settings: plot.settings, byType, alerts };
}

/** GeoJSON exige anel fechado; o desenho no mapa não fecha sozinho. */
function closeRings(polygon: z.infer<typeof polygonSchema>): z.infer<typeof polygonSchema> {
  return {
    type: "Polygon",
    coordinates: polygon.coordinates.map((ring) => {
      const first = ring[0]!;
      const last = ring[ring.length - 1]!;
      return first[0] === last[0] && first[1] === last[1] ? ring : [...ring, first];
    }),
  };
}

export async function removeImage(path: string, app: FastifyInstance): Promise<void> {
  try {
    await rm(path);
  } catch (err) {
    if (err instanceof Error && "code" in err && err.code === "ENOENT") return;
    app.log.warn({ err, path }, "não foi possível apagar a imagem da análise");
  }
}

export interface PlotRoutesDeps {
  readonly registry: AdapterRegistry;
  readonly uploadDir: string;
  readonly fetchTile: TileFetcher;
}

export async function registerPlotRoutes(app: FastifyInstance, deps: PlotRoutesDeps): Promise<void> {
  app.get("/api/plots", async () => {
    const { rows } = await pool.query<PlotRow>(`SELECT ${PLOT_SELECT} FROM plots ORDER BY created_at DESC`);
    return rows.map(toPlotDto);
  });

  app.post("/api/plots", async (req, reply) => {
    const parsed = createPlotSchema.safeParse(req.body);
    if (!parsed.success) return reply.code(400).send({ error: parsed.error.message });

    const geometry = closeRings(parsed.data.geometry);
    const { rows } = await pool.query<PlotRow>(
      `INSERT INTO plots (name, kind, geom) VALUES ($1, $2, ST_SetSRID(ST_GeomFromGeoJSON($3), 4326)) RETURNING ${PLOT_SELECT}`,
      [parsed.data.name, parsed.data.kind, JSON.stringify(geometry)],
    );
    return reply.code(201).send(toPlotDto(rows[0]!));
  });

  app.patch("/api/plots/:id", async (req, reply) => {
    const params = idParamSchema.safeParse(req.params);
    const body = plotSettingsSchema.safeParse(req.body);
    if (!params.success) return reply.code(400).send({ error: params.error.message });
    if (!body.success) return reply.code(400).send({ error: body.error.message });

    const { rows } = await pool.query<PlotRow>(
      `UPDATE plots SET settings = settings || $2::jsonb WHERE id = $1 RETURNING ${PLOT_SELECT}`,
      [params.data.id, JSON.stringify(body.data)],
    );
    const row = rows[0];
    if (!row) return reply.code(404).send({ error: "Área não encontrada" });
    return toPlotDto(row);
  });

  app.delete("/api/plots/:id", async (req, reply) => {
    const params = idParamSchema.safeParse(req.params);
    if (!params.success) return reply.code(400).send({ error: params.error.message });

    const images = await pool.query<Pick<AnalysisRow, "image_path">>(
      `SELECT image_path FROM analyses WHERE plot_id = $1`,
      [params.data.id],
    );
    const deleted = await pool.query(`DELETE FROM plots WHERE id = $1`, [params.data.id]);
    if (deleted.rowCount === 0) return reply.code(404).send({ error: "Área não encontrada" });

    // FK tem ON DELETE CASCADE; só os arquivos ficam por nossa conta
    await Promise.all(images.rows.map((row) => removeImage(row.image_path, app)));
    return reply.code(204).send();
  });

  app.get("/api/plots/:id/insights", async (req, reply) => {
    const params = idParamSchema.safeParse(req.params);
    if (!params.success) return reply.code(400).send({ error: params.error.message });

    const plots = await pool.query<PlotRow>(`SELECT ${PLOT_SELECT} FROM plots WHERE id = $1`, [params.data.id]);
    const plot = plots.rows[0];
    if (!plot) return reply.code(404).send({ error: "Área não encontrada" });

    const { rows } = await pool.query<DoneAnalysis>(
      // A leitura vale no mês da imagem, quando o usuário informou a data dela
      `SELECT id, type, result, COALESCE(taken_at, created_at) AS created_at FROM analyses
       WHERE plot_id = $1 AND status = 'done' ORDER BY COALESCE(taken_at, created_at) ASC, created_at ASC`,
      [params.data.id],
    );
    return buildPlotInsights(toPlotDto(plot), rows);
  });

  app.get("/api/plots/:id/weather", async (req, reply) => {
    const params = idParamSchema.safeParse(req.params);
    if (!params.success) return reply.code(400).send({ error: params.error.message });

    const plots = await pool.query<{ kind: string; settings: unknown; lat: number; lng: number }>(
      `SELECT kind, settings, ST_Y(ST_Centroid(geom)) AS lat, ST_X(ST_Centroid(geom)) AS lng FROM plots WHERE id = $1`,
      [params.data.id],
    );
    const plot = plots.rows[0];
    if (!plot) return reply.code(404).send({ error: "Área não encontrada" });
    if (plot.kind !== "reservoir") return reply.code(400).send({ error: "Chuva só está disponível para reservatórios" });

    const { rows } = await pool.query<DoneAnalysis>(
      `SELECT id, type, result, COALESCE(taken_at, created_at) AS created_at FROM analyses
       WHERE plot_id = $1 AND status = 'done' AND type = $2 ORDER BY COALESCE(taken_at, created_at) ASC, created_at ASC`,
      [params.data.id, ANALYSIS_TYPE_BY_KIND.reservoir],
    );
    const type = ANALYSIS_TYPE_BY_KIND.reservoir;
    // Recarga só entre leituras plausíveis: um volume acima da capacidade inventaria uma recarga
    const { accepted: series } = screenReadings({
      type,
      areaHa: 0,
      settings: plotSettingsSchema.parse(plot.settings),
      series: seriesByType(rows).get(type)?.series ?? [],
    });

    try {
      const rain = await fetchDailyRain(params.data.id, Number(plot.lat), Number(plot.lng));
      return buildWeather(rain.daily, rain.today, refillEvents(series));
    } catch (err) {
      if (!(err instanceof WeatherError)) throw err;
      req.log.warn({ err, plotId: params.data.id }, "falha ao consultar chuva");
      return reply.code(503).send({ error: err.message });
    }
  });

  app.post("/api/plots/:id/analyses", async (req, reply) => {
    const params = idParamSchema.safeParse(req.params);
    const body = analyzePlotSchema.safeParse(req.body);
    if (!params.success) return reply.code(400).send({ error: params.error.message });
    if (!body.success) return reply.code(400).send({ error: body.error.message });
    if (!deps.registry.has(body.data.type)) {
      return reply.code(400).send({ error: `Tipo de análise desconhecido: ${body.data.type}` });
    }

    const area = await loadAnalysisArea(params.data.id);
    if (!area) return reply.code(404).send({ error: "Área não encontrada" });
    const expectedType = ANALYSIS_TYPE_BY_KIND[area.kind];
    if (body.data.type !== expectedType) {
      return reply
        .code(400)
        .send({ error: `Área do tipo ${area.kind} só aceita análise ${expectedType}, recebido ${body.data.type}` });
    }

    let capture;
    const captureStart = performance.now();
    try {
      capture = await captureBbox(area.bbox, CAPTURE_ZOOM, deps.fetchTile);
    } catch (err) {
      if (err instanceof CaptureError) return reply.code(400).send({ error: err.message });
      throw err;
    }
    const captureMs = Math.round(performance.now() - captureStart);

    const analysisParams = buildAnalyzeParams(area, {
      metersPerPixel: capture.metersPerPixel,
      width: capture.width,
      height: capture.height,
      captureMs,
    });
    const imagePath = join(deps.uploadDir, `${randomUUID()}.png`);
    await writeFile(imagePath, capture.png);
    const inserted = await pool.query<AnalysisRow>(
      `INSERT INTO analyses (type, plot_id, image_path, params) VALUES ($1, $2, $3, $4) RETURNING *`,
      [body.data.type, params.data.id, imagePath, JSON.stringify(analysisParams)],
    );
    return reply.code(202).send(toDto(inserted.rows[0]!));
  });
}

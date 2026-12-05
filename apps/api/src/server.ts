import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { extname, join, resolve } from "node:path";

import cors from "@fastify/cors";
import multipart from "@fastify/multipart";
import fastifyStatic from "@fastify/static";
import Fastify from "fastify";
import { z } from "zod";

import { AdapterRegistry } from "./adapters.js";
import { migrate, pool, toDto, type AnalysisRow } from "./db.js";
import { adapterUrls, env } from "./env.js";
import { imageTakenAt } from "./insights.js";
import { ANALYSIS_TYPE_BY_KIND, buildAnalyzeParams, loadAnalysisArea, registerPlotRoutes, removeImage } from "./plots.js";
import { ImageError, imageSize, uploadedImageScale } from "./image.js";
import { startWorker } from "./worker.js";

const MAX_IMAGE_BYTES = 50 * 1024 * 1024;

const createFieldsSchema = z.object({
  type: z.string().min(1),
  plotId: z.uuid().optional(),
  params: z.string().optional(),
  /** Data da imagem (YYYY-MM-DD); obrigatória quando a análise é de uma área, porque põe a leitura no mês dela. */
  takenAt: z.iso.date().optional(),
});

const listQuerySchema = z.object({
  type: z.string().optional(),
  plotId: z.uuid().optional(),
});

const idParamSchema = z.object({ id: z.uuid() });

interface UploadedImage {
  readonly filename: string;
  readonly buffer: Buffer;
}

const uploadDir = resolve(env.UPLOAD_DIR);
await mkdir(uploadDir, { recursive: true });
await migrate();

const app = Fastify({ logger: true });
const registry = await AdapterRegistry.discover(adapterUrls, app.log);
await app.register(cors, { origin: true });
await app.register(multipart, { limits: { fileSize: MAX_IMAGE_BYTES, files: 1 } });
await app.register(fastifyStatic, { root: uploadDir, prefix: "/api/uploads/" });
// Tiles da cena CBERS-4A recortada por data/cbers/extrair.sh; pasta pode não existir fora da demonstração
await mkdir(env.CBERS_TILES_DIR, { recursive: true });
await app.register(fastifyStatic, { root: resolve(env.CBERS_TILES_DIR), prefix: "/api/cbers-tiles/", decorateReply: false });

await registerPlotRoutes(app);

app.get("/api/health", async () => ({ ok: true }));

app.get("/api/analysis-types", async () => registry.list());

app.post("/api/analyses", async (req, reply) => {
  const fields: Record<string, string> = {};
  let image: UploadedImage | undefined;

  for await (const part of req.parts()) {
    if (part.type === "file") {
      image = { filename: part.filename, buffer: await part.toBuffer() };
    } else {
      fields[part.fieldname] = String(part.value);
    }
  }

  const parsed = createFieldsSchema.safeParse(fields);
  if (!parsed.success) return reply.code(400).send({ error: parsed.error.message });
  if (!image || image.buffer.length === 0) return reply.code(400).send({ error: "Imagem obrigatória" });
  if (!registry.has(parsed.data.type)) {
    return reply.code(400).send({ error: `Tipo de análise desconhecido ou com o adaptador fora do ar: ${parsed.data.type}` });
  }
  let takenAt: Date | null = null;
  if (parsed.data.takenAt !== undefined) {
    takenAt = imageTakenAt(parsed.data.takenAt, new Date());
    if (!takenAt) return reply.code(400).send({ error: "A data da imagem não pode ser depois de hoje" });
  }
  let params = parsed.data.params ?? null;
  if (parsed.data.plotId !== undefined) {
    // Sem a data, a leitura cairia no mês do envio, e uma imagem atrasada desfaria a série
    if (!takenAt) return reply.code(400).send({ error: "Informe a data da imagem: ela decide o mês da leitura" });
    // Vinculada a uma área, a análise entra no histórico mensal dela: o tipo tem que bater com o kind
    const area = await loadAnalysisArea(parsed.data.plotId);
    if (!area) return reply.code(404).send({ error: "Área não encontrada" });
    const expectedType = ANALYSIS_TYPE_BY_KIND[area.kind];
    if (parsed.data.type !== expectedType) {
      return reply
        .code(400)
        .send({ error: `Área do tipo ${area.kind} só aceita análise ${expectedType}, recebido ${parsed.data.type}` });
    }
    // A imagem do mês cobre o retângulo da área: daí saem o tamanho do pixel e os parâmetros da
    // análise. O `params` do cliente não vale aqui, para a área não ser descrita por quem envia.
    try {
      const size = await imageSize(image.buffer);
      const metersPerPixel = uploadedImageScale(area.bbox, size.width, size.height);
      params = JSON.stringify(buildAnalyzeParams(area, { metersPerPixel, ...size }));
    } catch (err) {
      if (err instanceof ImageError) return reply.code(400).send({ error: err.message });
      throw err;
    }
  }

  const imagePath = join(uploadDir, `${randomUUID()}${extname(image.filename)}`);
  await writeFile(imagePath, image.buffer);

  const { rows } = await pool.query<AnalysisRow>(
    `INSERT INTO analyses (type, plot_id, image_path, params, taken_at) VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [parsed.data.type, parsed.data.plotId ?? null, imagePath, params, takenAt],
  );
  const row = rows[0];
  if (!row) throw new Error("INSERT não retornou linha");
  return reply.code(202).send(toDto(row));
});

app.get("/api/analyses", async (req, reply) => {
  const parsed = listQuerySchema.safeParse(req.query);
  if (!parsed.success) return reply.code(400).send({ error: parsed.error.message });

  const { rows } = await pool.query<AnalysisRow>(
    `SELECT * FROM analyses
     WHERE ($1::text IS NULL OR type = $1) AND ($2::uuid IS NULL OR plot_id = $2)
     ORDER BY created_at DESC LIMIT 200`,
    [parsed.data.type ?? null, parsed.data.plotId ?? null],
  );
  return rows.map(toDto);
});

app.get("/api/analyses/:id", async (req, reply) => {
  const parsed = idParamSchema.safeParse(req.params);
  if (!parsed.success) return reply.code(400).send({ error: parsed.error.message });

  const { rows } = await pool.query<AnalysisRow>(`SELECT * FROM analyses WHERE id = $1`, [parsed.data.id]);
  const row = rows[0];
  if (!row) return reply.code(404).send({ error: "Análise não encontrada" });
  return toDto(row);
});

app.delete("/api/analyses/:id", async (req, reply) => {
  const parsed = idParamSchema.safeParse(req.params);
  if (!parsed.success) return reply.code(400).send({ error: parsed.error.message });

  const { rows } = await pool.query<Pick<AnalysisRow, "image_path">>(
    `DELETE FROM analyses WHERE id = $1 RETURNING image_path`,
    [parsed.data.id],
  );
  const row = rows[0];
  if (!row) return reply.code(404).send({ error: "Análise não encontrada" });
  await removeImage(row.image_path, app);
  return reply.code(204).send();
});

const stopWorker = startWorker(registry, app.log);

const shutdown = async (): Promise<void> => {
  stopWorker();
  await app.close();
  await pool.end();
  process.exit(0);
};
process.on("SIGTERM", () => void shutdown());
process.on("SIGINT", () => void shutdown());

await app.listen({ port: env.PORT, host: "0.0.0.0" });

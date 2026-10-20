import { readFile } from "node:fs/promises";
import { basename } from "node:path";

import type { FastifyBaseLogger } from "fastify";

import type { AdapterRegistry } from "./adapters.js";
import { pool, type AnalysisRow } from "./db.js";

// ponytail: um worker, polling de 1s na tabela; trocar por BullMQ se precisar de vários workers
export function startWorker(registry: AdapterRegistry, log: FastifyBaseLogger): () => void {
  let stopped = false;

  const tick = async (): Promise<void> => {
    if (stopped) return;
    try {
      await processNext(registry, log);
    } catch (err) {
      log.error({ err }, "worker: falha inesperada");
    } finally {
      if (!stopped) setTimeout(() => void tick(), 1_000);
    }
  };
  void tick();

  return () => {
    stopped = true;
  };
}

async function processNext(registry: AdapterRegistry, log: FastifyBaseLogger): Promise<void> {
  const { rows } = await pool.query<AnalysisRow>(`
    UPDATE analyses SET status = 'running', started_at = now()
    WHERE id = (
      SELECT id FROM analyses WHERE status = 'queued'
      ORDER BY created_at LIMIT 1 FOR UPDATE SKIP LOCKED
    )
    RETURNING *
  `);
  const job = rows[0];
  if (!job) return;

  log.info({ id: job.id, type: job.type }, "worker: processando");
  try {
    const image = await readFile(job.image_path);
    const result = await registry.analyze({
      type: job.type,
      image,
      filename: basename(job.image_path),
      params: job.params,
    });
    await pool.query(
      `UPDATE analyses SET status = 'done', result = $2, finished_at = now() WHERE id = $1`,
      [job.id, result],
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    log.warn({ id: job.id, err }, "worker: análise falhou");
    await pool.query(
      `UPDATE analyses SET status = 'failed', error = $2, finished_at = now() WHERE id = $1`,
      [job.id, message],
    );
  }
}

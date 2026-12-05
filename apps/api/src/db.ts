import { basename } from "node:path";

import pg from "pg";
import { z } from "zod";

import { env } from "./env.js";
import type { AnalysisResult } from "./adapters.js";

export const pool = new pg.Pool({ connectionString: env.DATABASE_URL });

export type AnalysisStatus = "queued" | "running" | "done" | "failed";

/** Parâmetros gravados pela captura por tiles. `.loose()` preserva chaves livres do upload manual. */
export const analysisParamsSchema = z
  .object({
    metersPerPixel: z.number().optional(),
    width: z.number().optional(),
    height: z.number().optional(),
    areaHa: z.number().optional(),
    captureMs: z.number().optional(),
    bbox: z.object({ west: z.number(), south: z.number(), east: z.number(), north: z.number() }).optional(),
  })
  .loose();
export type AnalysisParams = z.infer<typeof analysisParamsSchema>;

export interface AnalysisRow {
  readonly id: string;
  readonly type: string;
  readonly status: AnalysisStatus;
  readonly plot_id: string | null;
  readonly image_path: string;
  readonly params: string | null;
  readonly result: AnalysisResult | null;
  readonly error: string | null;
  readonly created_at: Date;
  /** Data da imagem enviada, quando informada; põe a leitura no mês da imagem. */
  readonly taken_at: Date | null;
  readonly started_at: Date | null;
  readonly finished_at: Date | null;
}

export interface AnalysisDto {
  readonly id: string;
  readonly type: string;
  readonly status: AnalysisStatus;
  readonly plotId: string | null;
  readonly imageUrl: string;
  readonly params: AnalysisParams | null;
  readonly result: AnalysisResult | null;
  readonly error: string | null;
  readonly createdAt: string;
  readonly takenAt: string | null;
  readonly startedAt: string | null;
  readonly finishedAt: string | null;
}

function parseParams(raw: string | null): AnalysisParams | null {
  if (!raw) return null;
  try {
    const parsed = analysisParamsSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null; // texto que não é JSON (upload manual com params livre)
  }
}

export function toDto(row: AnalysisRow): AnalysisDto {
  return {
    id: row.id,
    type: row.type,
    status: row.status,
    plotId: row.plot_id,
    imageUrl: `/api/uploads/${basename(row.image_path)}`,
    params: parseParams(row.params),
    result: row.result,
    error: row.error,
    createdAt: row.created_at.toISOString(),
    takenAt: row.taken_at?.toISOString() ?? null,
    startedAt: row.started_at?.toISOString() ?? null,
    finishedAt: row.finished_at?.toISOString() ?? null,
  };
}

// ponytail: migração inline com IF NOT EXISTS; trocar por ferramenta de migration quando houver ALTER TABLE
export async function migrate(): Promise<void> {
  await pool.query(`
    CREATE EXTENSION IF NOT EXISTS postgis;
    CREATE TABLE IF NOT EXISTS plots (
      id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      name        text NOT NULL,
      geom        geometry(Polygon, 4326) NOT NULL,
      created_at  timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS analyses (
      id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      type        text NOT NULL,
      status      text NOT NULL DEFAULT 'queued',
      plot_id     uuid,
      image_path  text NOT NULL,
      params      text,
      result      jsonb,
      error       text,
      created_at  timestamptz NOT NULL DEFAULT now(),
      started_at  timestamptz,
      finished_at timestamptz
    );
    CREATE INDEX IF NOT EXISTS analyses_status_created_idx ON analyses (status, created_at);
    ALTER TABLE plots ADD COLUMN IF NOT EXISTS settings jsonb NOT NULL DEFAULT '{}';
    ALTER TABLE analyses ADD COLUMN IF NOT EXISTS taken_at timestamptz;
    -- DEFAULT preenche as linhas existentes como eucalipto; depois sai, para o INSERT exigir kind
    ALTER TABLE plots ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'eucalyptus';
    ALTER TABLE plots ALTER COLUMN kind DROP DEFAULT;
    DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'plots_kind_check') THEN
        ALTER TABLE plots ADD CONSTRAINT plots_kind_check CHECK (kind IN ('eucalyptus', 'reservoir'));
      END IF;
    END $$;
    DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'analyses_plot_id_fkey') THEN
        ALTER TABLE analyses ADD CONSTRAINT analyses_plot_id_fkey
          FOREIGN KEY (plot_id) REFERENCES plots (id) ON DELETE CASCADE;
      END IF;
    END $$;
  `);
}

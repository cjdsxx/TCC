import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

import { z } from "zod";

// Mede a latência por etapa de uma análise (captura, fila, processamento) para o capítulo de avaliação.
// Uso: BENCH_RUNS=5 npm run bench  (API no ar e seed aplicado)

const envSchema = z.object({
  BENCH_API_URL: z.url().default("http://localhost:3000"),
  BENCH_RUNS: z.coerce.number().int().positive().default(5),
  // Uma área por tipo, separadas por vírgula. O reservatório precisa ser um sobre lâmina d'água de verdade:
  // nos retângulos de demonstração desenhados sobre terra o algoritmo de volume recusa a análise.
  BENCH_PLOT_NAME: z.string().min(1).default("Talhão 12,Reservatório Sede"),
});

const POLL_MS = 500;
const TIMEOUT_MS = 5 * 60_000;
const OUT_DIR = "bench";

const analysisTypeSchema = z.object({ type: z.string().min(1) });
const plotSchema = z.object({ id: z.uuid(), name: z.string(), kind: z.string() });
type BenchPlot = z.infer<typeof plotSchema>;
/** Cada tipo de análise só roda no seu tipo de área (POST /plots/:id/analyses devolve 400 no resto). */
const KIND_BY_TYPE: Readonly<Record<string, string>> = { eucalyptus_count: "eucalyptus", pool_capacity: "reservoir" };
const analysisSchema = z.object({
  id: z.uuid(),
  type: z.string(),
  status: z.enum(["queued", "running", "done", "failed"]),
  error: z.string().nullable(),
  params: z.object({ captureMs: z.number().optional() }).nullable(),
  createdAt: z.iso.datetime(),
  startedAt: z.iso.datetime().nullable(),
  finishedAt: z.iso.datetime().nullable(),
});
type Analysis = z.infer<typeof analysisSchema>;

export const STAGES = ["captureMs", "queueMs", "processMs", "totalMs", "wallMs"] as const;
export type Stage = (typeof STAGES)[number];
export type Stages = Readonly<Record<Stage, number>>;

export interface StageSummary {
  readonly n: number;
  readonly median: number;
  readonly p95: number;
}
export type Summary = Readonly<Record<Stage, StageSummary>>;

interface Run {
  readonly id: string;
  readonly status: Analysis["status"];
  readonly error: string | null;
  readonly wallMs: number;
  readonly stages: Stages | null;
}

export function median(values: readonly number[]): number {
  if (values.length === 0) return Number.NaN;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

/** Percentil por posto mais próximo (nearest-rank): p95 de [1..100] é 95. */
export function percentile(values: readonly number[], p: number): number {
  if (values.length === 0) return Number.NaN;
  const sorted = [...values].sort((a, b) => a - b);
  const rank = Math.max(1, Math.ceil((p / 100) * sorted.length));
  return sorted[rank - 1]!;
}

/** Etapas em ms a partir das datas do DTO. Exige análise concluída (startedAt e finishedAt preenchidos). */
export function computeStages(
  dto: Pick<Analysis, "params" | "createdAt" | "startedAt" | "finishedAt">,
  wallMs: number,
): Stages {
  if (!dto.startedAt || !dto.finishedAt) {
    throw new Error("Análise sem startedAt/finishedAt; não é possível calcular etapas");
  }
  const created = Date.parse(dto.createdAt);
  const started = Date.parse(dto.startedAt);
  const finished = Date.parse(dto.finishedAt);
  const captureMs = dto.params?.captureMs ?? 0;
  return {
    captureMs,
    queueMs: started - created,
    processMs: finished - started,
    totalMs: finished - created + captureMs,
    wallMs,
  };
}

export function summarize(runs: readonly Stages[]): Summary {
  const entries = STAGES.map((stage) => {
    const values = runs.map((run) => run[stage]);
    return [stage, { n: values.length, median: median(values), p95: percentile(values, 95) }] as const;
  });
  return Object.fromEntries(entries) as Summary;
}

export function formatTable(type: string, summary: Summary): string {
  const rows = STAGES.map(
    (stage) => `| ${stage} | ${summary[stage].median.toFixed(0)} | ${summary[stage].p95.toFixed(0)} |`,
  );
  return [`### ${type} (n=${summary.totalMs.n})`, "", "| Etapa | Mediana (ms) | p95 (ms) |", "|---|---:|---:|", ...rows].join("\n");
}

async function request<T>(apiUrl: string, path: string, schema: z.ZodType<T>, init?: RequestInit): Promise<T> {
  const response = await fetch(`${apiUrl}${path}`, init);
  if (!response.ok) {
    throw new Error(`${init?.method ?? "GET"} ${path} respondeu ${response.status}: ${await response.text()}`);
  }
  return schema.parse(await response.json());
}

async function waitForAnalysis(apiUrl: string, id: string): Promise<Analysis> {
  const deadline = Date.now() + TIMEOUT_MS;
  while (Date.now() < deadline) {
    const dto = await request(apiUrl, `/api/analyses/${id}`, analysisSchema);
    if (dto.status === "done" || dto.status === "failed") return dto;
    await sleep(POLL_MS);
  }
  throw new Error(`Análise ${id} não terminou em ${TIMEOUT_MS / 1000}s`);
}

async function runOnce(apiUrl: string, plotId: string, type: string): Promise<Run> {
  const start = performance.now();
  const created = await request(apiUrl, `/api/plots/${plotId}/analyses`, analysisSchema, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ type }),
  });
  const dto = await waitForAnalysis(apiUrl, created.id);
  const wallMs = Math.round(performance.now() - start);
  const stages = dto.status === "done" ? computeStages(dto, wallMs) : null;
  return { id: dto.id, status: dto.status, error: dto.error, wallMs, stages };
}

async function main(): Promise<void> {
  const env = envSchema.parse(process.env);
  const plotNames = env.BENCH_PLOT_NAME.split(",").map((name) => name.trim());
  const plots = await request(env.BENCH_API_URL, "/api/plots", z.array(plotSchema));
  const types = await request(env.BENCH_API_URL, "/api/analysis-types", z.array(analysisTypeSchema));

  console.log(`${env.BENCH_RUNS} execuções por tipo.\n`);
  const byType: Record<string, { plot: BenchPlot; runs: Run[]; summary: Summary }> = {};
  for (const { type } of types) {
    const candidates = plots.filter((p) => p.kind === KIND_BY_TYPE[type]);
    const plot = candidates.find((p) => plotNames.includes(p.name));
    if (!plot) {
      const available = candidates.map((p) => p.name).join(", ") || "nenhuma; rode npm run seed";
      throw new Error(`Nenhuma área de BENCH_PLOT_NAME serve a ${type}. Áreas desse tipo: ${available}.`);
    }
    console.log(`[${type}] área: ${plot.name} (${plot.id})`);
    const runs: Run[] = [];
    for (let i = 1; i <= env.BENCH_RUNS; i++) {
      const run = await runOnce(env.BENCH_API_URL, plot.id, type);
      runs.push(run);
      console.error(`[${type}] ${i}/${env.BENCH_RUNS} ${run.status} em ${run.wallMs} ms ${run.error ?? ""}`);
    }
    const summary = summarize(runs.flatMap((run) => (run.stages ? [run.stages] : [])));
    byType[type] = { plot, runs, summary };
    console.log(`${formatTable(type, summary)}\n`);
  }

  await mkdir(OUT_DIR, { recursive: true });
  const outPath = join(OUT_DIR, `${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  await writeFile(outPath, JSON.stringify({ apiUrl: env.BENCH_API_URL, runs: env.BENCH_RUNS, byType }, null, 2));
  console.log(`Dados brutos em ${outPath}`);
  const ids = Object.values(byType).flatMap((t) => t.runs.map((r) => r.id));
  console.log(`Análises criadas (não há rota para apagar): ${ids.join(", ")}`);
}

if (process.argv[1]?.endsWith("bench.ts")) await main();

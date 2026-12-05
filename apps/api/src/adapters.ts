import { setTimeout as sleep } from "node:timers/promises";

import { z } from "zod";

const adapterInfoSchema = z.object({
  type: z.string().min(1),
  name: z.string(),
  version: z.string(),
});
export type AdapterInfo = z.infer<typeof adapterInfoSchema>;

const analysisResultSchema = z.object({
  summary: z.object({
    metric: z.string(),
    value: z.number(),
    unit: z.string(),
    error: z.number().optional(),
    /** Medida do algoritmo ou número de referência que o adaptador põe no lugar dela. Ausente vale como medida. */
    basis: z.enum(["measured", "reference"]).optional(),
  }),
  detections: z
    .array(
      z.object({
        x: z.number(),
        y: z.number(),
        w: z.number().optional(),
        h: z.number().optional(),
        label: z.string().optional(),
        score: z.number().optional(),
      }),
    )
    .optional(),
  overlay_png_base64: z.string().optional(),
  /** De onde veio o número (modelo, parcelas anotadas, referência). Texto livre do adaptador. */
  source: z.string().max(200).optional(),
  /** Avisos do modelo sobre o resultado (ex. imagem sem resolução para achar falhas). */
  warnings: z.array(z.string().max(500)).max(10).optional(),
});
export type AnalysisResult = z.infer<typeof analysisResultSchema>;

const adapterRefusalSchema = z.object({ detail: z.string().min(1).max(1000) });

/**
 * Métrica e unidade que os tipos de área da plataforma esperam de cada tipo de análise. Um resultado
 * desses tipos em outra unidade (litros no lugar de m³, por exemplo) é recusado antes de virar leitura.
 * Tipo de análise sem tipo de área, como o de um adaptador novo, não tem essa conferência.
 */
const EXPECTED_SUMMARY: Readonly<Record<string, { readonly metric: string; readonly unit: string }>> = {
  eucalyptus_count: { metric: "tree_count", unit: "árvores" },
  pool_capacity: { metric: "volume_m3", unit: "m³" },
};

export class AdapterError extends Error {
  constructor(
    message: string,
    readonly adapterType: string,
    readonly httpStatus?: number,
  ) {
    super(message);
    this.name = "AdapterError";
  }
}

interface RegisteredAdapter {
  readonly url: string;
  readonly info: AdapterInfo;
}

export interface AnalyzeInput {
  readonly type: string;
  readonly image: Buffer;
  readonly filename: string;
  readonly params: string | null;
}

/** O que o registro usa de um logger; o do Fastify e o `console` servem. */
export interface RegistryLog {
  info(msg: string): void;
  warn(msg: string): void;
  error(msg: string): void;
}

export interface DiscoverRetry {
  /** Tentativas de /health no início, antes de o servidor subir sem o adaptador. */
  readonly attempts: number;
  readonly intervalMs: number;
  /** Intervalo da procura em segundo plano pelo adaptador que não respondeu no início. */
  readonly backgroundMs: number;
}

const DEFAULT_RETRY: DiscoverRetry = { attempts: 30, intervalMs: 1_000, backgroundMs: 30_000 };

export class AdapterRegistry {
  private readonly byType = new Map<string, RegisteredAdapter>();

  private constructor(private readonly log: RegistryLog) {}

  /**
   * Chama /health de cada URL até responder. O adaptador que não responde não impede o início: o
   * servidor sobe com os outros e segue procurando por ele em segundo plano. /health fora do contrato e
   * tipo repetido param o início, porque são erro de configuração e não melhoram com o tempo.
   */
  static async discover(urls: readonly string[], log: RegistryLog = console, retry: DiscoverRetry = DEFAULT_RETRY): Promise<AdapterRegistry> {
    const registry = new AdapterRegistry(log);
    const entries = await Promise.all(urls.map((url) => fetchInfoWithRetry(url, retry)));
    entries.forEach((entry, i) => {
      if (entry) {
        registry.add(entry);
        return;
      }
      log.warn(`Adaptador em ${urls[i]} não respondeu /health; o servidor segue sem ele e tenta de novo a cada ${retry.backgroundMs / 1000} s`);
      void registry.lookFor(urls[i]!, retry);
    });
    return registry;
  }

  private add(entry: RegisteredAdapter): void {
    if (this.byType.has(entry.info.type)) {
      throw new Error(`Tipo de análise duplicado entre adaptadores: ${entry.info.type}`);
    }
    this.byType.set(entry.info.type, entry);
  }

  /** Procura em segundo plano, sem prender o processo, o adaptador que faltou no início. */
  private async lookFor(url: string, retry: DiscoverRetry): Promise<void> {
    for (;;) {
      await sleep(retry.backgroundMs, undefined, { ref: false });
      try {
        const entry = await fetchInfo(url);
        if (!entry) continue;
        this.add(entry);
        this.log.info(`Adaptador ${entry.info.type} em ${url} respondeu e foi registrado`);
        return;
      } catch (err) {
        this.log.error(`Adaptador em ${url} ficou fora do registro: ${err instanceof Error ? err.message : String(err)}`);
        return;
      }
    }
  }

  list(): readonly AdapterInfo[] {
    return [...this.byType.values()].map((entry) => entry.info);
  }

  has(type: string): boolean {
    return this.byType.has(type);
  }

  async analyze(input: AnalyzeInput): Promise<AnalysisResult> {
    const adapter = this.byType.get(input.type);
    if (!adapter) throw new AdapterError("Tipo de análise desconhecido", input.type);

    const form = new FormData();
    form.append("image", new Blob([Uint8Array.from(input.image)]), input.filename);
    if (input.params) form.append("params", input.params);

    const response = await fetch(`${adapter.url}/analyze`, {
      method: "POST",
      body: form,
      signal: AbortSignal.timeout(5 * 60_000),
    });
    if (!response.ok) {
      // 422 traz em `detail` o motivo da recusa (ex. imagem sem resolução); é o que o painel mostra
      const body = adapterRefusalSchema.safeParse(await response.json().catch(() => null));
      const message = body.success ? body.data.detail : `Adaptador respondeu ${response.status}`;
      throw new AdapterError(message, input.type, response.status);
    }
    const parsed = analysisResultSchema.safeParse(await response.json());
    if (!parsed.success) {
      throw new AdapterError(`Resposta fora do contrato: ${parsed.error.message}`, input.type);
    }
    const expected = EXPECTED_SUMMARY[input.type];
    const { metric, unit } = parsed.data.summary;
    if (expected && (metric !== expected.metric || unit !== expected.unit)) {
      throw new AdapterError(`Métrica ou unidade inesperada para ${input.type}: ${metric} em ${unit}; a plataforma espera ${expected.metric} em ${expected.unit}`, input.type);
    }
    return parsed.data;
  }
}

/** Uma chamada a /health: o adaptador registrado, `null` se ele não respondeu, erro se respondeu fora do contrato. */
async function fetchInfo(url: string): Promise<RegisteredAdapter | null> {
  let body: unknown = undefined;
  try {
    const response = await fetch(`${url}/health`, { signal: AbortSignal.timeout(2_000) });
    if (response.ok) body = await response.json();
  } catch {
    // adaptador ainda subindo ou fora do ar
  }
  if (body === undefined) return null;
  // Respondeu: forma errada não melhora com nova tentativa
  const info = adapterInfoSchema.safeParse(body);
  if (!info.success) throw new Error(`Adaptador em ${url} respondeu /health fora do contrato: ${info.error.message}`);
  return { url, info: info.data };
}

async function fetchInfoWithRetry(url: string, retry: DiscoverRetry): Promise<RegisteredAdapter | null> {
  for (let attempt = 1; attempt <= retry.attempts; attempt++) {
    const entry = await fetchInfo(url);
    if (entry) return entry;
    if (attempt < retry.attempts) await sleep(retry.intervalMs);
  }
  return null;
}

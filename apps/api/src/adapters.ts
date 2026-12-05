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

export class AdapterRegistry {
  private constructor(private readonly byType: ReadonlyMap<string, RegisteredAdapter>) {}

  /** Chama /health de cada URL até responder. Falha no boot se algum adaptador não subir. */
  static async discover(urls: readonly string[]): Promise<AdapterRegistry> {
    const entries = await Promise.all(urls.map(fetchInfoWithRetry));
    const byType = new Map<string, RegisteredAdapter>();
    for (const entry of entries) {
      if (byType.has(entry.info.type)) {
        throw new Error(`Tipo de análise duplicado entre adaptadores: ${entry.info.type}`);
      }
      byType.set(entry.info.type, entry);
    }
    return new AdapterRegistry(byType);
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
    return parsed.data;
  }
}

async function fetchInfoWithRetry(url: string): Promise<RegisteredAdapter> {
  const maxAttempts = 30;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    let body: unknown = undefined;
    try {
      const response = await fetch(`${url}/health`, { signal: AbortSignal.timeout(2_000) });
      if (response.ok) body = await response.json();
    } catch {
      // adaptador ainda subindo; tenta de novo
    }
    if (body !== undefined) {
      // Respondeu: forma errada não melhora com nova tentativa
      const info = adapterInfoSchema.safeParse(body);
      if (!info.success) throw new Error(`Adaptador em ${url} respondeu /health fora do contrato: ${info.error.message}`);
      return { url, info: info.data };
    }
    await sleep(1_000);
  }
  throw new Error(`Adaptador em ${url} não respondeu /health após ${maxAttempts} tentativas`);
}

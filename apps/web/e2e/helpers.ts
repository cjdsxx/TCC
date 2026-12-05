import { crc32, deflateSync } from "node:zlib";

import { expect, type APIRequestContext, type Locator, type Page } from "@playwright/test";

export const API_URL = process.env.E2E_API_URL ?? "http://localhost:3000";

export type PlotKind = "eucalyptus" | "reservoir";

export interface PlotDto {
  readonly id: string;
  readonly name: string;
  readonly kind: PlotKind;
  readonly areaHa: number;
  readonly settings?: { readonly expectedTreesPerHa?: number };
}

export function uniqueName(prefix: string): string {
  return `${prefix} ${Date.now()}`;
}

/** Quadrado de ~300 m em área rural do Sul de Minas (mesma região dos dados de demonstração). */
const RURAL_SQUARE = {
  type: "Polygon",
  coordinates: [
    [
      [-45.1215, -21.3115],
      [-45.1185, -21.3115],
      [-45.1185, -21.3085],
      [-45.1215, -21.3085],
      [-45.1215, -21.3115],
    ],
  ],
} as const;

/**
 * Borda de um reservatório escavado que existe na região de demonstração (o do "Reservatório Sede" do seed).
 * O algoritmo de volume só conclui onde há lâmina d'água; num quadrado qualquer ele recusa a análise.
 */
const REAL_RESERVOIR = {
  type: "Polygon",
  coordinates: [
    [
      [-42.866528, -17.799998],
      [-42.866498, -17.799913],
      [-42.86639, -17.799842],
      [-42.866006, -17.799835],
      [-42.865291, -17.799845],
      [-42.865183, -17.799876],
      [-42.86509, -17.799927],
      [-42.865031, -17.800015],
      [-42.865026, -17.800237],
      [-42.865055, -17.800313],
      [-42.865115, -17.800363],
      [-42.865648, -17.800426],
      [-42.866185, -17.800485],
      [-42.866313, -17.800477],
      [-42.866414, -17.800431],
      [-42.866465, -17.800359],
      [-42.866524, -17.800109],
      [-42.866528, -17.799998],
    ],
  ],
} as const;

const GEOMETRY_BY_KIND = { eucalyptus: RURAL_SQUARE, reservoir: REAL_RESERVOIR } as const;

export async function createPlot(request: APIRequestContext, name: string, kind: PlotKind = "eucalyptus"): Promise<PlotDto> {
  const res = await request.post(`${API_URL}/api/plots`, { data: { name, kind, geometry: GEOMETRY_BY_KIND[kind] } });
  expect(res.status(), await res.text()).toBe(201);
  return (await res.json()) as PlotDto;
}

export async function listPlots(request: APIRequestContext): Promise<PlotDto[]> {
  const res = await request.get(`${API_URL}/api/plots`);
  expect(res.ok()).toBe(true);
  return (await res.json()) as PlotDto[];
}

/** Tolera 404 (já apagado) e 405 (rota ainda não implementada) para o afterEach nunca mascarar o teste. */
export async function deletePlot(request: APIRequestContext, id: string): Promise<void> {
  const res = await request.delete(`${API_URL}/api/plots/${id}`);
  expect([204, 404, 405], `DELETE /api/plots/${id} respondeu ${res.status()}`).toContain(res.status());
}

export async function deleteAnalysis(request: APIRequestContext, id: string): Promise<void> {
  const res = await request.delete(`${API_URL}/api/analyses/${id}`);
  expect([204, 404], `DELETE /api/analyses/${id} respondeu ${res.status()}`).toContain(res.status());
}

export async function gotoView(page: Page, label: "Painel" | "Mapa e áreas" | "Análises"): Promise<void> {
  await page.getByRole("navigation", { name: "Seções" }).getByRole("button", { name: label }).click();
  await expect(page.getByRole("heading", { level: 1, name: label })).toBeVisible();
}

export function plotPanel(page: Page, plotName: string): Locator {
  return page.getByRole("region", { name: `Área ${plotName}` });
}

export async function selectPlotChip(page: Page, plotName: string): Promise<Locator> {
  await page.getByRole("list", { name: "Áreas cadastradas" }).getByRole("button", { name: plotName }).click();
  const panel = plotPanel(page, plotName);
  await expect(panel.getByRole("heading", { level: 2, name: plotName })).toBeVisible();
  return panel;
}

/** Dispara a leitura por satélite (o tipo vem do tipo da área) e espera a linha "Concluída" em "Últimas análises". */
export async function runPlotAnalysis(panel: Locator, typeLabel: "Eucalipto" | "Reservatório", timeout: number): Promise<void> {
  await panel.getByRole("button", { name: "Nova leitura" }).click();
  const recent = panel.getByRole("list", { name: "Últimas análises" });
  await expect(recent.getByRole("button", { name: new RegExp(`^${typeLabel}\\s+Status: Concluída`) })).toBeVisible({ timeout });
}

function pngChunk(type: string, data: Buffer): Buffer {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const typed = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(typed));
  return Buffer.concat([length, typed, crc]);
}

/** PNG RGB 8 bits, verde com gradiente, gerado só com zlib: evita depender de fixture binária. */
export function makePng(size = 64): Buffer {
  const stride = size * 3 + 1; // byte de filtro (0) + RGB por linha
  const raw = Buffer.alloc(stride * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * stride + 1 + x * 3;
      raw[i] = 40;
      raw[i + 1] = 110 + ((x + y) % 80);
      raw[i + 2] = 30;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // profundidade de bits
  ihdr[9] = 2; // tipo de cor RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", deflateSync(raw)),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

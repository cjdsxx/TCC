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

/**
 * Envia a imagem do mês pelo formulário da área, com a data dela, e espera mais uma linha "Concluída" em
 * "Últimas análises". O tipo da análise vem do tipo da área.
 */
export async function uploadMonthImage(
  panel: Locator,
  image: { readonly name: string; readonly buffer: Buffer },
  options: { readonly typeLabel: "Eucalipto" | "Reservatório"; readonly date: string; readonly timeout: number },
): Promise<void> {
  const recent = panel.getByRole("list", { name: "Últimas análises" });
  const done = recent.getByRole("button", { name: new RegExp(`^${options.typeLabel}\\s+Status: Concluída`) });
  const before = await done.count();
  const form = panel.getByRole("form", { name: "Enviar imagem do mês" });
  await form.getByLabel("Imagem do mês").setInputFiles({ name: image.name, mimeType: "image/png", buffer: image.buffer });
  await form.getByLabel(/Data da imagem/).fill(options.date);
  await form.getByRole("button", { name: "Enviar imagem do mês" }).click();
  await expect(done).toHaveCount(before + 1, { timeout: options.timeout });
}

function pngChunk(type: string, data: Buffer): Buffer {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const typed = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(typed));
  return Buffer.concat([length, typed, crc]);
}

type Rgb = readonly [number, number, number];

/** PNG RGB 8 bits gerado só com zlib, pixel a pixel: evita depender de fixture binária. */
function encodePng(width: number, height: number, pixel: (x: number, y: number) => Rgb): Buffer {
  const stride = width * 3 + 1; // byte de filtro (0) + RGB por linha
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * stride + 1 + x * 3;
      const [r, g, b] = pixel(x, y);
      raw[i] = r;
      raw[i + 1] = g;
      raw[i + 2] = b;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // profundidade de bits
  ihdr[9] = 2; // tipo de cor RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", deflateSync(raw)),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

/** Verde com gradiente, `width` × `height` px (quadrado por padrão). */
export function makePng(width = 64, height = width): Buffer {
  return encodePng(width, height, (x, y) => [40, 110 + ((x + y) % 80), 30]);
}

/**
 * Imagem sintética do reservatório da demonstração, recortada no retângulo dele (cerca de 159 × 73 m, a 0,5 m
 * por pixel): uma faixa de solo na borda e a lâmina d'água no resto, na cor que o adaptador de volume reconhece. Uma lâmina
 * pequena demais para o contorno pede mais profundidade que a configurada, e o algoritmo recusa.
 */
export function makeReservoirPng(): Buffer {
  const [width, height] = [318, 146];
  const water = (x: number, y: number): boolean => Math.abs(x - width / 2) < width * 0.475 && Math.abs(y - height / 2) < height * 0.475;
  return encodePng(width, height, (x, y) => (water(x, y) ? [40, 120, 60] : [150, 110, 60]));
}

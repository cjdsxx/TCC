/**
 * Parser do CSV de cadastro de áreas, no formato que o Excel brasileiro exporta:
 * uma linha por vértice, linhas com o mesmo nome formam uma área.
 * Puro e sem dependências: os testes rodam com `npx tsx --test src/csv.test.ts`.
 */
import type { Polygon } from "geojson";

import type { PlotKind } from "./kinds";

/** [lng, lat], a ordem do GeoJSON. */
export type Vertex = readonly [number, number];

export interface CsvArea {
  readonly name: string;
  /** null quando o tipo da primeira linha não é reconhecido. */
  readonly kind: PlotKind | null;
  readonly vertices: readonly Vertex[];
  readonly areaHa: number;
  /** Vazio quando a área pode ser cadastrada. */
  readonly errors: readonly string[];
}

export interface CsvParseResult {
  readonly areas: readonly CsvArea[];
  /** Problemas que não pertencem a nenhuma área (arquivo, cabeçalho, linha sem nome). */
  readonly errors: readonly string[];
}

const COLUMNS = {
  name: ["nome"],
  kind: ["tipo"],
  lat: ["latitude", "lat"],
  lng: ["longitude", "lng", "lon"],
} as const;

const KIND_BY_WORD: Readonly<Record<string, PlotKind>> = { eucalipto: "eucalyptus", reservatorio: "reservoir" };

/** Minúsculas, sem acento e sem aspas: "Reservatório" e "RESERVATORIO" viram "reservatorio". */
function normalize(text: string): string {
  return text.trim().replace(/^"|"$/g, "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

/** Aceita "-21,3150" e "-21.3150". */
function parseDecimal(text: string): number | null {
  const cleaned = text.trim().replace(/^"|"$/g, "").replace(",", ".");
  if (cleaned === "") return null;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}

/** Projeção equiretangular local + fórmula do laço: erro desprezível para áreas de poucos km. */
export function estimateAreaHa(vertices: readonly Vertex[]): number {
  if (vertices.length < 3) return 0;
  const lat0 = (vertices.reduce((sum, [, lat]) => sum + lat, 0) / vertices.length) * (Math.PI / 180);
  const points = vertices.map(([lng, lat]) => [lng * 111_320 * Math.cos(lat0), lat * 110_540] as const);
  let twiceArea = 0;
  points.forEach(([x1, y1], i) => {
    const [x2, y2] = points[(i + 1) % points.length] ?? [x1, y1];
    twiceArea += x1 * y2 - x2 * y1;
  });
  return Math.abs(twiceArea) / 2 / 10_000;
}

interface Draft {
  kind: PlotKind | null;
  vertices: Vertex[];
  errors: string[];
}

function findColumns(header: readonly string[]): Record<keyof typeof COLUMNS, number> | null {
  const names = header.map(normalize);
  const index = (aliases: readonly string[]) => names.findIndex((n) => aliases.includes(n));
  const found = { name: index(COLUMNS.name), kind: index(COLUMNS.kind), lat: index(COLUMNS.lat), lng: index(COLUMNS.lng) };
  return Object.values(found).every((i) => i >= 0) ? found : null;
}

function finish(name: string, draft: Draft): CsvArea {
  const first = draft.vertices[0];
  const last = draft.vertices[draft.vertices.length - 1];
  // Contorno fechado (último vértice = primeiro) é comum em exportações de GIS
  const vertices = draft.vertices.length > 3 && first && last && first[0] === last[0] && first[1] === last[1] ? draft.vertices.slice(0, -1) : draft.vertices;
  const errors = [...draft.errors];
  if (vertices.length < 3) errors.push(`Precisa de pelo menos 3 vértices válidos (tem ${vertices.length}).`);
  return { name, kind: draft.kind, vertices, areaHa: estimateAreaHa(vertices), errors };
}

export function parseAreasCsv(text: string): CsvParseResult {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
  const headerIndex = lines.findIndex((l) => l.trim() !== "");
  const headerLine = lines[headerIndex];
  if (headerLine === undefined) return { areas: [], errors: ["O arquivo está vazio."] };

  const separator = headerLine.includes(";") ? ";" : ",";
  const columns = findColumns(headerLine.split(separator));
  if (!columns) {
    return { areas: [], errors: ["A primeira linha precisa ser o cabeçalho com as colunas nome, tipo, latitude e longitude."] };
  }

  const drafts = new Map<string, Draft>();
  const errors: string[] = [];
  lines.forEach((line, i) => {
    if (i <= headerIndex || line.trim() === "") return;
    const lineNo = i + 1;
    const cells = line.split(separator);
    const name = (cells[columns.name] ?? "").trim().replace(/^"|"$/g, "");
    if (cells.length < 4 || name === "") {
      errors.push(`Linha ${lineNo}: faltam colunas ou o nome está vazio.`);
      return;
    }
    const kind = KIND_BY_WORD[normalize(cells[columns.kind] ?? "")] ?? null;
    const draft = drafts.get(name) ?? { kind, vertices: [], errors: [] };
    drafts.set(name, draft);

    if (kind === null) draft.errors.push(`Linha ${lineNo}: tipo "${(cells[columns.kind] ?? "").trim()}" não reconhecido (use eucalipto ou reservatorio).`);
    else if (draft.kind !== kind) draft.errors.push(`Linha ${lineNo}: tipo diferente das outras linhas de "${name}".`);

    const lat = parseDecimal(cells[columns.lat] ?? "");
    const lng = parseDecimal(cells[columns.lng] ?? "");
    if (lat === null || lat < -90 || lat > 90) draft.errors.push(`Linha ${lineNo}: latitude inválida (deve estar entre -90 e 90).`);
    else if (lng === null || lng < -180 || lng > 180) draft.errors.push(`Linha ${lineNo}: longitude inválida (deve estar entre -180 e 180).`);
    else draft.vertices.push([lng, lat]);
  });

  return { areas: [...drafts].map(([name, draft]) => finish(name, draft)), errors };
}

export function toPolygon(area: CsvArea): Polygon {
  const ring = area.vertices.map(([lng, lat]) => [lng, lat]);
  const first = ring[0];
  return { type: "Polygon", coordinates: [first ? [...ring, first] : ring] };
}

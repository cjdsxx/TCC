import sharp from "sharp";

export interface Bbox {
  readonly west: number;
  readonly south: number;
  readonly east: number;
  readonly north: number;
}

export interface Capture {
  readonly png: Buffer;
  readonly width: number;
  readonly height: number;
  readonly metersPerPixel: number;
}

export class CaptureError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CaptureError";
  }
}

const TILE_SIZE = 256;
const MAX_TILES = 120;
const EARTH_CIRCUMFERENCE_M = 40_075_016.686;

/** Coordenada de tile fracionária (Web Mercator, esquema XYZ). */
export function lngLatToTile(lng: number, lat: number, zoom: number): { x: number; y: number } {
  const n = 2 ** zoom;
  const latRad = (lat * Math.PI) / 180;
  return {
    x: ((lng + 180) / 360) * n,
    y: ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n,
  };
}

export function metersPerPixel(lat: number, zoom: number): number {
  return (EARTH_CIRCUMFERENCE_M * Math.cos((lat * Math.PI) / 180)) / (TILE_SIZE * 2 ** zoom);
}

export type TileFetcher = (z: number, x: number, y: number) => Promise<Buffer>;

export function makeHttpTileFetcher(urlTemplate: string): TileFetcher {
  return async (z, x, y) => {
    const url = urlTemplate.replace("{z}", String(z)).replace("{x}", String(x)).replace("{y}", String(y));
    const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    if (!response.ok) throw new CaptureError(`Tile ${z}/${x}/${y} respondeu ${response.status}`);
    return Buffer.from(await response.arrayBuffer());
  };
}

/** Baixa os tiles que cobrem o bbox, monta um mosaico e recorta exatamente o bbox. */
export async function captureBbox(bbox: Bbox, zoom: number, fetchTile: TileFetcher): Promise<Capture> {
  const topLeft = lngLatToTile(bbox.west, bbox.north, zoom);
  const bottomRight = lngLatToTile(bbox.east, bbox.south, zoom);
  const xMin = Math.floor(topLeft.x);
  const yMin = Math.floor(topLeft.y);
  const xMax = Math.floor(bottomRight.x);
  const yMax = Math.floor(bottomRight.y);

  const cols = xMax - xMin + 1;
  const rows = yMax - yMin + 1;
  if (cols * rows > MAX_TILES) {
    throw new CaptureError(`Área grande demais: ${cols * rows} tiles (máximo ${MAX_TILES}). Divida o talhão.`);
  }

  const coords: ReadonlyArray<{ x: number; y: number }> = Array.from({ length: cols * rows }, (_, i) => ({
    x: xMin + (i % cols),
    y: yMin + Math.floor(i / cols),
  }));
  const tiles = await Promise.all(coords.map((c) => fetchTile(zoom, c.x, c.y)));

  const mosaic = await sharp({
    create: { width: cols * TILE_SIZE, height: rows * TILE_SIZE, channels: 3, background: "#000" },
  })
    .composite(tiles.map((input, i) => ({ input, left: (coords[i]!.x - xMin) * TILE_SIZE, top: (coords[i]!.y - yMin) * TILE_SIZE })))
    .png()
    .toBuffer();

  const left = Math.floor((topLeft.x - xMin) * TILE_SIZE);
  const top = Math.floor((topLeft.y - yMin) * TILE_SIZE);
  const width = Math.max(1, Math.ceil((bottomRight.x - xMin) * TILE_SIZE) - left);
  const height = Math.max(1, Math.ceil((bottomRight.y - yMin) * TILE_SIZE) - top);

  const png = await sharp(mosaic).extract({ left, top, width, height }).png().toBuffer();
  const centerLat = (bbox.north + bbox.south) / 2;
  return { png, width, height, metersPerPixel: metersPerPixel(centerLat, zoom) };
}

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

const ASPECT_TOLERANCE = 0.05;
const ASPECT_SLACK_PX = 3;

/**
 * Tamanho do pixel, em metros, de uma imagem que o usuário enviou para uma área. A imagem precisa
 * cobrir o retângulo envolvente da área, o mesmo enquadramento da captura: daí o pixel sai da
 * divisão do retângulo pelas dimensões da imagem. Lança `CaptureError` se a proporção não bate.
 */
export function uploadedImageScale(bbox: Bbox, width: number, height: number): number {
  const centerLat = (bbox.north + bbox.south) / 2;
  const widthM = ((bbox.east - bbox.west) / 360) * EARTH_CIRCUMFERENCE_M * Math.cos((centerLat * Math.PI) / 180);
  const heightM = ((bbox.north - bbox.south) / 360) * EARTH_CIRCUMFERENCE_M;
  if (!(widthM > 0) || !(heightM > 0)) throw new CaptureError("A área não tem retângulo envolvente para enquadrar a imagem.");

  const expectedHeight = (width * heightM) / widthM;
  if (Math.abs(height - expectedHeight) > Math.max(ASPECT_SLACK_PX, expectedHeight * ASPECT_TOLERANCE)) {
    throw new CaptureError(
      `A imagem enviada (${width} × ${height} px) não tem a proporção do retângulo da área ` +
        `(${Math.round(widthM)} × ${Math.round(heightM)} m). Envie a imagem recortada no retângulo envolvente da área.`,
    );
  }
  return Math.sqrt((widthM / width) * (heightM / height));
}

/** Teto de pixels da imagem enviada: o adaptador a abre inteira na memória. A maior captura tem 7,9 milhões. */
const MAX_IMAGE_PIXELS = 100_000_000;

/**
 * Dimensões da imagem enviada. `CaptureError` se o arquivo não abre, se traz rotação nos metadados (os
 * adaptadores divergem ao aplicá-la, e o contorno cairia no lugar errado) ou se passa de `maxPixels`.
 */
export async function imageSize(image: Buffer, maxPixels = MAX_IMAGE_PIXELS): Promise<{ readonly width: number; readonly height: number }> {
  // Só o cabeçalho é lido aqui; o limite de pixels é o desta função, com a mensagem dela. Arquivo que o sharp
  // não abre e arquivo sem dimensões são, para o usuário, o mesmo caso.
  const metadata = await sharp(image, { limitInputPixels: false })
    .metadata()
    .catch(() => null);
  if (!metadata || !(metadata.width > 0) || !(metadata.height > 0)) {
    throw new CaptureError("O arquivo enviado não é uma imagem que a plataforma consiga abrir.");
  }
  const { width, height, orientation } = metadata;
  if (orientation !== undefined && orientation !== 1) {
    throw new CaptureError("A imagem traz rotação nos metadados. Grave-a já na orientação certa, com o norte em cima, e envie de novo.");
  }
  if (width * height > maxPixels) {
    throw new CaptureError(
      `A imagem enviada tem ${Math.round((width * height) / 1e6)} milhões de pixels (máximo de ${Math.round(maxPixels / 1e6)} milhões). Reduza a imagem ou divida a área.`,
    );
  }
  return { width, height };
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
    throw new CaptureError(`Área grande demais: ${cols * rows} tiles (máximo ${MAX_TILES}). Divida a área.`);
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

import sharp from "sharp";

export interface Bbox {
  readonly west: number;
  readonly south: number;
  readonly east: number;
  readonly north: number;
}

export class ImageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ImageError";
  }
}

const EARTH_CIRCUMFERENCE_M = 40_075_016.686;
const ASPECT_TOLERANCE = 0.05;
const ASPECT_SLACK_PX = 3;

/**
 * Tamanho do pixel, em metros, de uma imagem que o usuário enviou para uma área. A imagem precisa
 * cobrir o retângulo envolvente da área: daí o pixel sai da divisão do retângulo pelas dimensões da
 * imagem. Lança `ImageError` se a proporção não bate.
 */
export function uploadedImageScale(bbox: Bbox, width: number, height: number): number {
  const centerLat = (bbox.north + bbox.south) / 2;
  const widthM = ((bbox.east - bbox.west) / 360) * EARTH_CIRCUMFERENCE_M * Math.cos((centerLat * Math.PI) / 180);
  const heightM = ((bbox.north - bbox.south) / 360) * EARTH_CIRCUMFERENCE_M;
  if (!(widthM > 0) || !(heightM > 0)) throw new ImageError("A área não tem retângulo envolvente para enquadrar a imagem.");

  const expectedHeight = (width * heightM) / widthM;
  if (Math.abs(height - expectedHeight) > Math.max(ASPECT_SLACK_PX, expectedHeight * ASPECT_TOLERANCE)) {
    throw new ImageError(
      `A imagem enviada (${width} × ${height} px) não tem a proporção do retângulo da área ` +
        `(${Math.round(widthM)} × ${Math.round(heightM)} m). Envie a imagem recortada no retângulo envolvente da área.`,
    );
  }
  return Math.sqrt((widthM / width) * (heightM / height));
}

/** Teto de pixels da imagem enviada: o adaptador a abre inteira na memória. */
const MAX_IMAGE_PIXELS = 100_000_000;

/**
 * Dimensões da imagem enviada. `ImageError` se o arquivo não abre, se traz rotação nos metadados (os
 * adaptadores divergem ao aplicá-la, e o contorno cairia no lugar errado) ou se passa de `maxPixels`.
 */
export async function imageSize(image: Buffer, maxPixels = MAX_IMAGE_PIXELS): Promise<{ readonly width: number; readonly height: number }> {
  // Só o cabeçalho é lido aqui; o limite de pixels é o desta função, com a mensagem dela. Arquivo que o sharp
  // não abre e arquivo sem dimensões são, para o usuário, o mesmo caso.
  const metadata = await sharp(image, { limitInputPixels: false })
    .metadata()
    .catch(() => null);
  if (!metadata || !(metadata.width > 0) || !(metadata.height > 0)) {
    throw new ImageError("O arquivo enviado não é uma imagem que a plataforma consiga abrir.");
  }
  const { width, height, orientation } = metadata;
  if (orientation !== undefined && orientation !== 1) {
    throw new ImageError("A imagem traz rotação nos metadados. Grave-a já na orientação certa, com o norte em cima, e envie de novo.");
  }
  if (width * height > maxPixels) {
    throw new ImageError(
      `A imagem enviada tem ${Math.round((width * height) / 1e6)} milhões de pixels (máximo de ${Math.round(maxPixels / 1e6)} milhões). Reduza a imagem ou divida a área.`,
    );
  }
  return { width, height };
}

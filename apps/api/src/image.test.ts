import assert from "node:assert/strict";
import { test } from "node:test";

import { ImageError, imageSize, uploadedImageScale } from "./image.js";

/** Retângulo envolvente do reservatório de contorno real da demonstração (cerca de 159 × 73 m). */
const RESERVOIR_BBOX = { west: -42.866528, south: -17.800485, east: -42.865026, north: -17.799835 };

test("uploadedImageScale: imagem que cobre o retângulo da área dá o tamanho do pixel", () => {
  // 280 × 128 px nesse retângulo dão 0,57 m por pixel
  const scale = uploadedImageScale(RESERVOIR_BBOX, 280, 128);
  assert.ok(Math.abs(scale - 0.57) < 0.01, String(scale));
  // A mesma área numa imagem com o dobro de pixels por lado tem metade do tamanho de pixel
  assert.ok(Math.abs(uploadedImageScale(RESERVOIR_BBOX, 560, 256) - scale / 2) < 1e-9);
});

test("uploadedImageScale: imagem fora da proporção do retângulo é recusada com o motivo", () => {
  assert.throws(() => uploadedImageScale(RESERVOIR_BBOX, 64, 64), (err: unknown) => err instanceof ImageError && /proporção do retângulo/.test(err.message));
  assert.throws(() => uploadedImageScale({ west: 0, south: 0, east: 0, north: 0 }, 64, 64), ImageError);
});

test("uploadedImageScale: área grande, com pixel de 0,3 m, passa na proporção", () => {
  const large = { west: -42.845, south: -17.795, east: -42.835, north: -17.787 }; // cerca de 1.060 × 890 m
  const scale = uploadedImageScale(large, 3533, 2968);
  assert.ok(Math.abs(scale - 0.3) < 0.01, String(scale));
});

test("imageSize: lê as dimensões e recusa arquivo que não é imagem", async () => {
  const sharp = (await import("sharp")).default;
  const png = await sharp({ create: { width: 40, height: 20, channels: 3, background: "#888" } }).png().toBuffer();
  assert.deepEqual(await imageSize(png), { width: 40, height: 20 });
  await assert.rejects(imageSize(Buffer.from("isto não é imagem")), /não é uma imagem/);
});

test("imageSize: recusa imagem com rotação nos metadados e imagem acima do teto de pixels", async () => {
  const sharp = (await import("sharp")).default;
  const flat = sharp({ create: { width: 40, height: 20, channels: 3, background: "#888" } });
  const rotated = await flat.clone().jpeg().withMetadata({ orientation: 6 }).toBuffer();
  await assert.rejects(imageSize(rotated), /rotação nos metadados/);
  const upright = await flat.clone().jpeg().withMetadata({ orientation: 1 }).toBuffer();
  assert.deepEqual(await imageSize(upright), { width: 40, height: 20 });
  await assert.rejects(imageSize(await flat.clone().png().toBuffer(), 500), /máximo de/);
});

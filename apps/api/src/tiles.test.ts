import assert from "node:assert/strict";
import { test } from "node:test";

import { CaptureError, captureBbox, imageSize, lngLatToTile, metersPerPixel, uploadedImageScale } from "./tiles.js";

/** Retângulo envolvente do reservatório de contorno real da demonstração (cerca de 159 × 73 m). */
const RESERVOIR_BBOX = { west: -42.866528, south: -17.800485, east: -42.865026, north: -17.799835 };

test("lngLatToTile: origem do mapa cai no tile 0,0 em zoom 0", () => {
  const t = lngLatToTile(-180, 85.0511, 0);
  assert.ok(Math.abs(t.x) < 1e-6 && Math.abs(t.y) < 1e-3);
});

test("lngLatToTile: Greenwich/equador é o centro em zoom 1", () => {
  const t = lngLatToTile(0, 0, 1);
  assert.equal(t.x, 1);
  assert.ok(Math.abs(t.y - 1) < 1e-9);
});

test("metersPerPixel: zoom 18 no equador ~0,6 m", () => {
  assert.ok(Math.abs(metersPerPixel(0, 18) - 0.597) < 0.01);
});

test("captureBbox: recorta exatamente o bbox e passa metersPerPixel", async () => {
  // Um tile cinza de 256x256 para qualquer coordenada
  const sharp = (await import("sharp")).default;
  const grey = await sharp({ create: { width: 256, height: 256, channels: 3, background: "#888" } }).png().toBuffer();
  const fetched: string[] = [];
  const capture = await captureBbox(
    { west: -45.001, south: -21.001, east: -45.0, north: -21.0 },
    16,
    async (z, x, y) => {
      fetched.push(`${z}/${x}/${y}`);
      return grey;
    },
  );
  assert.ok(fetched.length >= 1 && fetched.length <= 4);
  assert.ok(capture.width > 0 && capture.height > 0);
  assert.ok(capture.metersPerPixel > 2 && capture.metersPerPixel < 2.5);
});

test("captureBbox: rejeita área grande demais", async () => {
  await assert.rejects(
    captureBbox({ west: -46, south: -22, east: -45, north: -21 }, 18, async () => Buffer.alloc(0)),
    /grande demais/,
  );
});

test("uploadedImageScale: imagem que cobre o retângulo da área dá o tamanho do pixel", () => {
  // 280 × 128 px é o recorte que a captura faz desse retângulo no nível 18 (0,57 m por pixel)
  const scale = uploadedImageScale(RESERVOIR_BBOX, 280, 128);
  assert.ok(Math.abs(scale - 0.57) < 0.01, String(scale));
  // A mesma área numa imagem com o dobro de pixels por lado tem metade do tamanho de pixel
  assert.ok(Math.abs(uploadedImageScale(RESERVOIR_BBOX, 560, 256) - scale / 2) < 1e-9);
});

test("uploadedImageScale: imagem fora da proporção do retângulo é recusada com o motivo", () => {
  assert.throws(() => uploadedImageScale(RESERVOIR_BBOX, 64, 64), (err: unknown) => err instanceof CaptureError && /proporção do retângulo/.test(err.message));
  assert.throws(() => uploadedImageScale({ west: 0, south: 0, east: 0, north: 0 }, 64, 64), CaptureError);
});

test("imageSize: lê as dimensões e recusa arquivo que não é imagem", async () => {
  const sharp = (await import("sharp")).default;
  const png = await sharp({ create: { width: 40, height: 20, channels: 3, background: "#888" } }).png().toBuffer();
  assert.deepEqual(await imageSize(png), { width: 40, height: 20 });
  await assert.rejects(imageSize(Buffer.from("isto não é imagem")), /não é uma imagem/);
});

test("uploadedImageScale: o recorte que a própria captura grava passa, de área mínima a área grande", async () => {
  const sharp = (await import("sharp")).default;
  const grey = await sharp({ create: { width: 256, height: 256, channels: 3, background: "#888" } }).png().toBuffer();
  const tiny = { west: -42.86600, south: -17.80002, east: -42.86597, north: -17.80000 }; // cerca de 3 × 2 m
  const large = { west: -42.845, south: -17.795, east: -42.835, north: -17.787 }; // cerca de 1.060 × 890 m
  for (const bbox of [tiny, RESERVOIR_BBOX, large]) {
    const capture = await captureBbox(bbox, 18, async () => grey);
    const scale = uploadedImageScale(bbox, capture.width, capture.height);
    // Em área mínima, os 2 pixels do arredondamento do recorte pesam na escala; nas outras, ela bate em 2%
    const tolerance = capture.width < 50 ? 0.5 : 0.02;
    assert.ok(Math.abs(scale / capture.metersPerPixel - 1) < tolerance, `${capture.width} × ${capture.height}: ${scale}`);
  }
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

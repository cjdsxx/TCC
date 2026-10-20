import assert from "node:assert/strict";
import { test } from "node:test";

import { captureBbox, lngLatToTile, metersPerPixel } from "./tiles.js";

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

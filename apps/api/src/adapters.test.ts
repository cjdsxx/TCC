import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, test } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";

import { AdapterError, AdapterRegistry } from "./adapters.js";

interface FakeAdapter {
  readonly health: unknown;
  readonly analyze?: { readonly status: number; readonly body: unknown };
}

const servers: Server[] = [];
after(() => servers.forEach((s) => s.close()));

/** Adaptador falso: responde /health e /analyze com o que o teste mandar. */
async function fakeAdapter({ health, analyze }: FakeAdapter): Promise<string> {
  const server = createServer((req, res) => {
    const reply = req.url === "/health" ? { status: 200, body: health } : (analyze ?? { status: 404, body: {} });
    req.resume();
    req.on("end", () => {
      res.writeHead(reply.status, { "content-type": "application/json" });
      res.end(JSON.stringify(reply.body));
    });
  });
  servers.push(server);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

const info = (type: string) => ({ type, name: `adaptador ${type}`, version: "1.0" });
const input = (type: string) => ({ type, image: Buffer.from([1, 2, 3]), filename: "a.png", params: null });

test("discover: registra cada adaptador pelo tipo que ele declara em /health", async () => {
  const registry = await AdapterRegistry.discover([await fakeAdapter({ health: info("a") }), await fakeAdapter({ health: info("b") })]);
  assert.deepEqual(registry.list().map((i) => i.type).sort(), ["a", "b"]);
  assert.equal(registry.has("a"), true);
  assert.equal(registry.has("c"), false);
});

test("discover: interrompe o início quando dois adaptadores declaram o mesmo tipo", async () => {
  const urls = [await fakeAdapter({ health: info("a") }), await fakeAdapter({ health: info("a") })];
  await assert.rejects(AdapterRegistry.discover(urls), /Tipo de análise duplicado entre adaptadores: a/);
});

test("discover: /health fora do contrato interrompe o início na hora, com o motivo", async () => {
  const url = await fakeAdapter({ health: { name: "sem tipo", version: "1" } });
  await assert.rejects(AdapterRegistry.discover([url]), /fora do contrato/);
});

test("discover: adaptador que não responde não impede o início; os outros ficam, e ele entra quando responder", async () => {
  let up = false;
  const late = createServer((req, res) => {
    req.resume();
    req.on("end", () => {
      res.writeHead(up ? 200 : 503, { "content-type": "application/json" });
      res.end(JSON.stringify(info("tarde")));
    });
  });
  servers.push(late);
  await new Promise<void>((resolve) => late.listen(0, "127.0.0.1", resolve));
  const lateUrl = `http://127.0.0.1:${(late.address() as AddressInfo).port}`;
  const silent = { info() {}, warn() {}, error() {} };

  const registry = await AdapterRegistry.discover([await fakeAdapter({ health: info("a") }), lateUrl], silent, { attempts: 2, intervalMs: 5, backgroundMs: 10 });
  assert.deepEqual(registry.list().map((i) => i.type), ["a"]);

  up = true;
  for (let i = 0; i < 200 && !registry.has("tarde"); i++) await sleep(10);
  assert.equal(registry.has("tarde"), true);
});

test("analyze: resultado na forma do contrato é aceito, e campos a mais são descartados", async () => {
  const body = { summary: { metric: "volume_m3", value: 960, unit: "m³", basis: "measured" }, warnings: ["ok"], extra: 1 };
  const registry = await AdapterRegistry.discover([await fakeAdapter({ health: info("pool"), analyze: { status: 200, body } })]);
  const result = await registry.analyze(input("pool"));
  assert.deepEqual(result, { summary: { metric: "volume_m3", value: 960, unit: "m³", basis: "measured" }, warnings: ["ok"] });
});

for (const [caso, body] of [
  ["valor em texto", { summary: { metric: "m", value: "960", unit: "m³" } }],
  ["sem unidade", { summary: { metric: "m", value: 960 } }],
  ["natureza desconhecida", { summary: { metric: "m", value: 960, unit: "m³", basis: "chute" } }],
  ["mais de dez avisos", { summary: { metric: "m", value: 960, unit: "m³" }, warnings: Array.from({ length: 11 }, () => "x") }],
] as const) {
  test(`analyze: resultado fora do contrato (${caso}) vira erro da análise, sem número`, async () => {
    const registry = await AdapterRegistry.discover([await fakeAdapter({ health: info("t"), analyze: { status: 200, body } })]);
    await assert.rejects(registry.analyze(input("t")), (err: unknown) => err instanceof AdapterError && /Resposta fora do contrato/.test(err.message));
  });
}

test("analyze: tipo de área conhecido recusa métrica ou unidade diferente da esperada", async () => {
  const emLitros = { summary: { metric: "volume_m3", value: 960_000, unit: "L" } };
  const registry = await AdapterRegistry.discover([await fakeAdapter({ health: info("pool_capacity"), analyze: { status: 200, body: emLitros } })]);
  await assert.rejects(registry.analyze(input("pool_capacity")), /Métrica ou unidade inesperada para pool_capacity: volume_m3 em L/);
  const certo = { summary: { metric: "volume_m3", value: 960, unit: "m³" } };
  const ok = await AdapterRegistry.discover([await fakeAdapter({ health: info("pool_capacity"), analyze: { status: 200, body: certo } })]);
  assert.equal((await ok.analyze(input("pool_capacity"))).summary.value, 960);
});

test("analyze: recusa do adaptador chega com o motivo que ele redigiu", async () => {
  const analyze = { status: 422, body: { detail: "Imagem sem resolução para contar árvores" } };
  const registry = await AdapterRegistry.discover([await fakeAdapter({ health: info("t"), analyze })]);
  await assert.rejects(registry.analyze(input("t")), (err: unknown) => {
    assert.ok(err instanceof AdapterError);
    assert.equal(err.message, "Imagem sem resolução para contar árvores");
    assert.equal(err.httpStatus, 422);
    return true;
  });
});

test("analyze: tipo sem adaptador registrado é erro, sem chamada de rede", async () => {
  const registry = await AdapterRegistry.discover([await fakeAdapter({ health: info("t") })]);
  await assert.rejects(registry.analyze(input("outro")), /Tipo de análise desconhecido/);
});

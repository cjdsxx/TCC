// Rodar com: npx tsx --test src/csv.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";

import { parseAreasCsv, toPolygon } from "./csv";

const EXCEL_BR = [
  "nome;tipo;latitude;longitude",
  "Talhão 31;eucalipto;-21,3150;-45,1180",
  "Talhão 31;eucalipto;-21,3150;-45,1140",
  "Talhão 31;eucalipto;-21,3185;-45,1140",
  "Talhão 31;eucalipto;-21,3185;-45,1180",
  "Reservatório Norte;Reservatório;-21,2950;-45,0920",
  "Reservatório Norte;Reservatório;-21,2950;-45,0905",
  "Reservatório Norte;Reservatório;-21,2962;-45,0900",
].join("\r\n");

test("formato do Excel brasileiro: ponto e vírgula, decimal com vírgula, tipo com acento", () => {
  const { areas, errors } = parseAreasCsv(String.fromCharCode(0xfeff) + EXCEL_BR + "\r\n");
  assert.deepEqual(errors, []);
  assert.equal(areas.length, 2);
  const [talhao, reservatorio] = areas;
  assert.equal(talhao?.name, "Talhão 31");
  assert.equal(talhao?.kind, "eucalyptus");
  assert.deepEqual(talhao?.vertices[0], [-45.118, -21.315]);
  assert.equal(talhao?.vertices.length, 4);
  assert.deepEqual(talhao?.errors, []);
  // ~0,35 km × 0,41 km ≈ 16 ha
  assert.ok(talhao && talhao.areaHa > 14 && talhao.areaHa < 18, `área ${talhao?.areaHa}`);
  assert.equal(reservatorio?.kind, "reservoir");
  assert.equal(reservatorio?.vertices.length, 3);
});

test("vírgula como separador, decimal com ponto, colunas em outra ordem, maiúsculas sem acento", () => {
  const csv = ["Latitude,Longitude,Nome,TIPO", "-21.1,-45.1,A,RESERVATORIO", "-21.1,-45.0,A,RESERVATORIO", "-21.0,-45.0,A,reservatorio"].join("\n");
  const { areas, errors } = parseAreasCsv(csv);
  assert.deepEqual(errors, []);
  assert.equal(areas[0]?.kind, "reservoir");
  assert.deepEqual(areas[0]?.vertices[2], [-45, -21]);
});

test("cabeçalho é obrigatório", () => {
  const { areas, errors } = parseAreasCsv("Talhão 1;eucalipto;-21,3;-45,1");
  assert.equal(areas.length, 0);
  assert.match(errors[0] ?? "", /cabeçalho/i);
});

test("arquivo vazio", () => {
  assert.match(parseAreasCsv("  \n").errors[0] ?? "", /vazio/i);
});

test("menos de 3 vértices vira erro da área", () => {
  const { areas } = parseAreasCsv("nome;tipo;latitude;longitude\nX;eucalipto;-21;-45\nX;eucalipto;-21;-45,1");
  assert.match(areas[0]?.errors[0] ?? "", /3 vértices/);
});

test("vértice final repetido (contorno fechado) não conta duas vezes", () => {
  const csv = "nome;tipo;latitude;longitude\nX;eucalipto;-21;-45\nX;eucalipto;-21;-45,1\nX;eucalipto;-21,1;-45,1\nX;eucalipto;-21;-45";
  assert.equal(parseAreasCsv(csv).areas[0]?.vertices.length, 3);
});

test("erros por linha: tipo desconhecido, coordenada fora do limite, número inválido", () => {
  const csv = [
    "nome;tipo;latitude;longitude",
    "X;café;-21;-45",
    "Y;eucalipto;-95;-45",
    "Y;eucalipto;-21;abc",
    "Y;eucalipto;-21;-45",
    "Y;eucalipto;-21;-45,1",
    "Y;eucalipto;-21,1;-45,1",
  ].join("\n");
  const { areas } = parseAreasCsv(csv);
  const x = areas.find((a) => a.name === "X");
  const y = areas.find((a) => a.name === "Y");
  assert.equal(x?.kind, null);
  assert.match(x?.errors.join(" ") ?? "", /Linha 2: tipo/);
  assert.match(y?.errors.join(" ") ?? "", /Linha 3: latitude/);
  assert.match(y?.errors.join(" ") ?? "", /Linha 4: longitude/);
  assert.equal(y?.vertices.length, 3);
});

test("tipo diferente para o mesmo nome é erro da linha", () => {
  const csv = "nome;tipo;latitude;longitude\nX;eucalipto;-21;-45\nX;reservatorio;-21;-45,1";
  assert.match(parseAreasCsv(csv).areas[0]?.errors[0] ?? "", /Linha 3: tipo/);
});

test("linha sem nome ou com colunas faltando é erro geral", () => {
  const { errors } = parseAreasCsv("nome;tipo;latitude;longitude\n;eucalipto;-21;-45\nX;eucalipto;-21");
  assert.equal(errors.length, 2);
  assert.match(errors[0] ?? "", /Linha 2/);
  assert.match(errors[1] ?? "", /Linha 3/);
});

test("toPolygon fecha o anel em [lng, lat]", () => {
  const area = parseAreasCsv(EXCEL_BR).areas[1];
  assert.ok(area);
  const ring = toPolygon(area).coordinates[0];
  assert.equal(ring?.length, 4);
  assert.deepEqual(ring?.[0], ring?.[3]);
});

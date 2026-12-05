// Exporta um SVG do artigo para PDF vetorial, no tamanho do viewBox, com o Chromium do Playwright.
// Uso, a partir de apps/web:   npx tsx e2e/_svg-para-pdf.ts ../../docs/artigo/img/arquitetura.svg
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { chromium } from "@playwright/test";

const entrada = process.argv[2];
if (!entrada) throw new Error("informe o arquivo .svg");
const svg = readFileSync(entrada, "utf-8");
const [, , largura, altura] = (/viewBox="([\d.\s-]+)"/.exec(svg)?.[1] ?? "0 0 1200 470").split(/\s+/).map(Number);
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.setContent(`<html><body style="margin:0">${svg.replace("<svg ", `<svg width="${largura}" height="${altura}" `)}</body></html>`);
  const saida = resolve(entrada.replace(/\.svg$/, ".pdf"));
  await page.pdf({ path: saida, width: `${largura}px`, height: `${altura}px`, printBackground: true, pageRanges: "1" });
  console.log(`gravado ${saida}`);
} finally {
  await browser.close();
}

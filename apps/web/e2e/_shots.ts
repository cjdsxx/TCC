// Capturas do painel para revisão visual: npx tsx e2e/_shots.ts (site em http://localhost:5174)
import { chromium } from "@playwright/test";

const OUT = "C:/Projetos Joabe/TCC/.playwright-mcp";
const BASE = process.env.E2E_BASE_URL ?? "http://localhost:5174";
const dark = process.argv.includes("--dark");
const suffix = dark ? "-dark" : "";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: "pt-BR", colorScheme: dark ? "dark" : "light" });
await page.goto(BASE);
await page.getByRole("heading", { level: 1, name: "Painel" }).waitFor();
await page.getByRole("list", { name: "Legenda" }).first().waitFor();
await page.waitForTimeout(800);
await page.screenshot({ path: `${OUT}/v5-painel${suffix}.png`, fullPage: true });

for (const [name, file] of [
  ["Talhão 7", "talhao"],
  ["Reservatório Córrego Fundo", "reservatorio"],
] as const) {
  await page.goto(BASE);
  await page.getByRole("button", { name: `Ver ${name}`, exact: true }).first().click();
  await page.getByRole("region", { name: `Área ${name}` }).waitFor();
  await page.getByRole("region", { name: "Este mês vs mês anterior" }).waitFor();
  await page.mouse.move(0, 0);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${OUT}/v5-${file}${suffix}.png`, fullPage: true });
}

await browser.close();

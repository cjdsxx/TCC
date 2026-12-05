// Diagnóstico: onde vai o tempo entre o clique em "Nova leitura" e o resultado na tela.
// Uso, com o sistema no ar, a partir de apps/web:  npx tsx e2e/_espera.ts
// Cria um reservatório de teste, pede uma leitura, lista cada resposta da API com o instante em que
// chegou (em ms depois do clique) e apaga o reservatório.
import { chromium } from "@playwright/test";

const BASE = process.env.E2E_BASE_URL ?? "http://localhost:5174";
const API = process.env.E2E_API_URL ?? "http://localhost:3000";
const RING = [
  [-42.866528, -17.799998], [-42.866498, -17.799913], [-42.86639, -17.799842], [-42.866006, -17.799835],
  [-42.865291, -17.799845], [-42.865183, -17.799876], [-42.86509, -17.799927], [-42.865031, -17.800015],
  [-42.865026, -17.800237], [-42.865055, -17.800313], [-42.865115, -17.800363], [-42.865648, -17.800426],
  [-42.866185, -17.800485], [-42.866313, -17.800477], [-42.866414, -17.800431], [-42.866465, -17.800359],
  [-42.866524, -17.800109], [-42.866528, -17.799998],
];

const name = `Espera ${Date.now()}`;
const created = await fetch(`${API}/api/plots`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ name, kind: "reservoir", geometry: { type: "Polygon", coordinates: [RING] } }),
});
const plot = (await created.json()) as { id: string };

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, locale: "pt-BR" });
  await page.goto(BASE);
  await page.getByRole("navigation", { name: "Seções" }).getByRole("button", { name: "Mapa e áreas" }).click();
  await page.getByRole("list", { name: "Áreas cadastradas" }).getByRole("button", { name }).click();
  const panel = page.getByRole("region", { name: `Área ${name}` });
  await panel.getByRole("button", { name: "Nova leitura" }).waitFor();

  let t0 = 0;
  page.on("response", (res) => {
    const url = new URL(res.url());
    if (!url.pathname.startsWith("/api/") || url.pathname.includes("tiles") || t0 === 0) return;
    console.log(`${String(Date.now() - t0).padStart(5)} ms  ${res.request().method()} ${url.pathname.replace(plot.id, ":id")}${url.search ? "?…" : ""}  ${res.status()}`);
  });
  page.on("request", (req) => {
    const url = new URL(req.url());
    if (url.pathname === "/api/analyses" && t0 !== 0) console.log(`${String(Date.now() - t0).padStart(5)} ms  pedido de /api/analyses`);
  });
  t0 = Date.now();
  await panel.getByRole("button", { name: "Nova leitura" }).click();
  await panel.getByRole("region", { name: "Este mês vs mês anterior" }).waitFor({ timeout: 60_000 });
  console.log(`${String(Date.now() - t0).padStart(5)} ms  resultado na tela`);
} finally {
  await browser.close();
  await fetch(`${API}/api/plots/${plot.id}`, { method: "DELETE" });
}

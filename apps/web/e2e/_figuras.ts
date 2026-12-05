// Figuras do artigo (docs/artigo/img). Uso, com o sistema no ar e só as seis áreas de demonstração:
//   npx tsx e2e/_figuras.ts painel                     o topo das duas abas do resumo e a seção de um reservatório, em três recortes
//   npx tsx e2e/_figuras.ts detalhe "<área>" <arquivo>   detalhe da análise mais recente da área
// FIG_OUT muda a pasta de saída. As capturas saem com 2 pixels por pixel de tela, e a largura da
// janela é escolhida para o texto da tela ficar legível na largura da página do artigo.
import { fileURLToPath } from "node:url";

import { chromium, type Locator, type Page } from "@playwright/test";

const OUT = process.env.FIG_OUT ?? fileURLToPath(new URL("../../../docs/artigo/img", import.meta.url));
const BASE = process.env.E2E_BASE_URL ?? "http://localhost:5174";
const [mode, plotName, fileName] = process.argv.slice(2);
const PAD = 12;

async function box(locator: Locator): Promise<{ x: number; y: number; width: number; height: number }> {
  const b = await locator.boundingBox();
  if (!b) throw new Error("elemento sem caixa");
  return b;
}

/** Recorte da página entre duas alturas, na largura de `frame`. A janela é alta: nada rola. */
async function shotRange(page: Page, frame: Locator, top: number, bottom: number, file: string): Promise<void> {
  const f = await box(frame);
  await page.screenshot({ path: `${OUT}/${file}`, clip: { x: f.x - PAD, y: top - PAD, width: f.width + 2 * PAD, height: bottom - top + 2 * PAD } });
  console.log(`gravada ${file}`);
}

/** Recorte que vai do topo de `first` à base de `last`. */
async function shotBetween(page: Page, frame: Locator, first: Locator, last: Locator, file: string): Promise<void> {
  const [a, z] = await Promise.all([box(first), box(last)]);
  await shotRange(page, frame, a.y, z.y + z.height, file);
}

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1320, height: 3400 }, deviceScaleFactor: 2, locale: "pt-BR", colorScheme: "light" });
const page = await context.newPage();
try {
  await page.goto(BASE);

  if (mode === "painel") {
    // Resumo: os alertas e os números principais de cada aba, que o artigo põe lado a lado. A janela estreita
    // deixa o texto legível em meia largura de página; a tabela por área e o gráfico ficam abaixo, fora do recorte.
    await page.setViewportSize({ width: 900, height: 3400 });
    await page.getByRole("heading", { level: 1, name: "Painel" }).waitFor();
    const panel = page.getByRole("tabpanel");
    const alerts = page.getByRole("region", { name: "Alertas" });
    const TABLE_CARD_TOP = 32; // do topo da tabela até acima do cartão que a contém

    const eucalyptus = page.getByRole("table", { name: "Talhões de eucalipto" });
    await eucalyptus.waitFor();
    await page.waitForTimeout(800);
    await shotRange(page, panel, (await box(alerts)).y, (await box(eucalyptus)).y - TABLE_CARD_TOP, "painel-eucalipto.png");

    await page.getByRole("tab", { name: /Reservatórios/ }).click();
    const reservoirs = page.getByRole("table", { name: "Reservatórios" });
    await reservoirs.waitFor();
    await page.waitForTimeout(1500); // chuva prevista de cada reservatório
    await shotRange(page, panel, (await box(alerts)).y, (await box(reservoirs)).y - TABLE_CARD_TOP, "painel-reservatorios.png");

    await page.setViewportSize({ width: 1320, height: 3400 });
    // Seção de um reservatório no mapa das áreas, em três recortes que o artigo põe lado a lado
    await page.getByRole("button", { name: "Ver Reservatório Córrego Fundo", exact: true }).first().click();
    const section = page.getByRole("region", { name: "Área Reservatório Córrego Fundo" }).getByRole("region", { name: "Reservatório", exact: true });
    await section.getByRole("region", { name: /Previsão de chuva/ }).waitFor();
    await page.mouse.move(0, 0);
    await page.waitForTimeout(2000);
    await shotBetween(page, section, section.getByRole("heading", { level: 3, name: "Água no reservatório" }), section.getByRole("figure", { name: /Volume de água por mês/ }), "area-reservatorio-a.png");
    await shotBetween(page, section, section.getByText("No ritmo atual de consumo"), section.getByRole("region", { name: /Previsão de chuva/ }), "area-reservatorio-b.png");
    await shotBetween(page, section, section.getByRole("group", { name: "Nível do reservatório" }), section.getByRole("group", { name: "Meses até esvaziar" }), "area-reservatorio-c.png");
  } else if (mode === "detalhe" && plotName && fileName) {
    await page.getByRole("navigation", { name: "Seções" }).getByRole("button", { name: "Análises" }).click();
    await page.getByLabel("Filtrar por área").selectOption({ label: plotName });
    await page.getByRole("button", { name: /^Abrir análise de/ }).first().click();
    const detail = page.getByRole("region", { name: "Detalhe da análise" });
    await detail.getByRole("img").waitFor();
    await page.waitForTimeout(800);
    await detail.screenshot({ path: `${OUT}/${fileName}` });
    console.log(`gravada ${fileName}`);
  } else {
    console.error('uso: npx tsx e2e/_figuras.ts painel | detalhe "<nome da área>" <arquivo.png>');
    process.exitCode = 1;
  }
} finally {
  await browser.close();
}

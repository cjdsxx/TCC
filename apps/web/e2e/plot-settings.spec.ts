import { expect, test } from "@playwright/test";

import { createPlot, deletePlot, gotoView, listPlots, makePng, selectPlotChip, uniqueName, uploadMonthImage, type PlotDto } from "./helpers";

test.describe("Configurações da área", () => {
  let plot: PlotDto;

  test.beforeEach(async ({ request }) => {
    plot = await createPlot(request, uniqueName("E2E Config"), "eucalyptus");
  });

  test.afterEach(async ({ request }) => {
    await deletePlot(request, plot.id);
  });

  test("talhão mostra só os campos de eucalipto e salva a densidade planejada", async ({ page, request }) => {
    await page.goto("/");
    await gotoView(page, "Mapa e áreas");
    const panel = await selectPlotChip(page, plot.name);

    const toggle = panel.getByRole("button", { name: "Configurações da área" });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(panel.getByLabel("Volume de madeira por árvore (m³)")).toBeVisible();
    await expect(panel.getByLabel("Capacidade do reservatório (m³)")).toHaveCount(0);
    await panel.getByLabel("Densidade planejada (árvores/ha)").fill("1000");
    await panel.getByRole("button", { name: "Salvar configurações" }).click();

    await expect
      .poll(async () => (await listPlots(request)).find((p) => p.id === plot.id)?.settings?.expectedTreesPerHa)
      .toBe(1000);

    // A configuração salva segue para o adaptador na leitura seguinte. Numa imagem de 5 m por pixel o algoritmo não
    // conta e o adaptador devolve a referência, que é a densidade recém-salva multiplicada pela área.
    await uploadMonthImage(panel, { name: "talhao.png", buffer: makePng(60, 64) }, { typeLabel: "Eucalipto", date: "2026-11-15", timeout: 90_000 });
    const reference = Math.round(1000 * plot.areaHa).toLocaleString("pt-BR");
    await expect(panel.getByRole("note")).toContainText(`referência de ${reference} árvores`);
  });
});

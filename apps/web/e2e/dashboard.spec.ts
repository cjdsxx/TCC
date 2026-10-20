import { expect, test } from "@playwright/test";

import { createPlot, deletePlot, plotPanel, uniqueName, type PlotDto } from "./helpers";

test.describe("Painel", () => {
  let eucalyptus: PlotDto;
  let reservoir: PlotDto;

  test.beforeEach(async ({ request }) => {
    eucalyptus = await createPlot(request, uniqueName("E2E Painel Talhão"), "eucalyptus");
    reservoir = await createPlot(request, uniqueName("E2E Painel Reservatório"), "reservoir");
  });

  test.afterEach(async ({ request }) => {
    await deletePlot(request, eucalyptus.id);
    await deletePlot(request, reservoir.id);
  });

  test("separa reservatórios e eucalipto, com alertas no topo", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "Painel" })).toBeVisible();

    await expect(page.getByRole("heading", { level: 2 }).first()).toHaveText("Alertas");
    await expect(page.getByRole("heading", { level: 2, name: "Reservatórios" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Eucalipto" })).toBeVisible();

    const reservoirs = page.getByRole("list", { name: "Nível de cada reservatório" });
    const item = reservoirs.getByRole("listitem").filter({ has: page.getByRole("heading", { level: 3, name: reservoir.name }) });
    await expect(item.getByText("Sem análises concluídas.")).toBeVisible();
    await expect(reservoirs.getByRole("heading", { name: eucalyptus.name })).toHaveCount(0);

    const table = page.getByRole("table", { name: "Talhões de eucalipto" });
    const row = table.getByRole("row").filter({ has: page.getByRole("rowheader", { name: eucalyptus.name }) });
    await expect(row.getByText("Sem análises concluídas.")).toBeVisible();
    await expect(page.getByText("Produção estimada de madeira", { exact: true })).toBeVisible();
  });

  test("Ver no mapa abre a vista do mapa com a área selecionada", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: `Ver ${reservoir.name} no mapa` }).click();

    await expect(page.getByRole("heading", { level: 1, name: "Mapa e áreas" })).toBeVisible();
    const panel = plotPanel(page, reservoir.name);
    await expect(panel.getByRole("heading", { level: 2, name: reservoir.name })).toBeVisible();
    await expect(panel.getByText("Reservatório", { exact: true })).toBeVisible();
  });
});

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

  test("uma aba por tipo de área, cada uma com seus alertas e uma linha por área", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "Painel" })).toBeVisible();

    const tabs = page.getByRole("tablist", { name: "Tipo de área" });
    await expect(tabs.getByRole("tab", { name: /Eucalipto/ })).toHaveAttribute("aria-selected", "true");
    const sections = page.getByRole("heading", { level: 2 });
    await expect(sections.nth(0)).toHaveText("Alertas");
    await expect(sections.nth(1)).toHaveText("Eucalipto");
    await expect(page.getByRole("table", { name: "Reservatórios" })).toHaveCount(0);

    const talhoes = page.getByRole("table", { name: "Talhões de eucalipto" });
    const talhaoRow = talhoes.getByRole("row").filter({ has: page.getByRole("rowheader", { name: eucalyptus.name }) });
    await expect(talhaoRow.getByText("Sem leituras ainda.")).toBeVisible();
    await expect(talhoes.getByRole("rowheader", { name: reservoir.name })).toHaveCount(0);
    await expect(page.getByRole("group", { name: "Árvores nos talhões" })).toBeVisible();
    await expect(page.getByRole("group", { name: "Madeira estimada" })).toBeVisible();

    await tabs.getByRole("tab", { name: /Reservatórios/ }).click();
    await expect(tabs.getByRole("tab", { name: /Reservatórios/ })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("table", { name: "Talhões de eucalipto" })).toHaveCount(0);
    const reservatorios = page.getByRole("table", { name: "Reservatórios" });
    const reservoirRow = reservatorios.getByRole("row").filter({ has: page.getByRole("rowheader", { name: reservoir.name }) });
    await expect(reservoirRow.getByText("Sem leituras ainda.")).toBeVisible();
    await expect(page.getByRole("group", { name: "Nível total dos reservatórios" })).toBeVisible();
  });

  test("Ver área abre o mapa com a área selecionada", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("tab", { name: /Reservatórios/ }).click();
    await page.getByRole("button", { name: `Ver ${reservoir.name}`, exact: true }).first().click();

    await expect(page.getByRole("heading", { level: 1, name: "Mapa e áreas" })).toBeVisible();
    const panel = plotPanel(page, reservoir.name);
    await expect(panel.getByRole("heading", { level: 2, name: reservoir.name })).toBeVisible();
    await expect(panel.getByText("Reservatório", { exact: true })).toBeVisible();
    await expect(page.getByRole("list", { name: "Legenda do mapa" })).toContainText("Crítico");
  });
});

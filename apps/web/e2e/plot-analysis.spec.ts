import { expect, test } from "@playwright/test";

import { createPlot, deletePlot, gotoView, makePng, makeReservoirPng, selectPlotChip, uniqueName, uploadMonthImage, type PlotDto } from "./helpers";

test.describe("Análise da imagem do mês de cada área", () => {
  let reservoir: PlotDto;
  let eucalyptus: PlotDto;

  test.beforeEach(async ({ request }) => {
    reservoir = await createPlot(request, uniqueName("E2E Análise Reservatório"), "reservoir");
    eucalyptus = await createPlot(request, uniqueName("E2E Análise Talhão"), "eucalyptus");
  });

  test.afterEach(async ({ request }) => {
    await deletePlot(request, reservoir.id);
    await deletePlot(request, eucalyptus.id);
  });

  test("cada área roda a análise do seu tipo, sem seletor, e aparece no histórico", async ({ page }) => {
    await page.goto("/");
    await gotoView(page, "Mapa e áreas");

    const reservoirPanel = await selectPlotChip(page, reservoir.name);
    await expect(reservoirPanel.getByLabel("Tipo de análise")).toHaveCount(0);
    await uploadMonthImage(reservoirPanel, { name: "reservatorio.png", buffer: makeReservoirPng() }, { typeLabel: "Reservatório", date: "2026-11-15", timeout: 60_000 });

    // Numa imagem de 5 m por pixel o algoritmo de contagem não conta, e o adaptador devolve a referência: a análise
    // conclui e fica no histórico, mas não vira leitura mensal nem indicador, e a tela da área avisa.
    const eucalyptusPanel = await selectPlotChip(page, eucalyptus.name);
    await uploadMonthImage(eucalyptusPanel, { name: "talhao.png", buffer: makePng(60, 64) }, { typeLabel: "Eucalipto", date: "2026-11-15", timeout: 90_000 });
    await expect(eucalyptusPanel.getByRole("note")).toContainText("devolveu uma referência");
    await expect(eucalyptusPanel.getByText("Ainda sem leituras")).toBeVisible();
    await expect(eucalyptusPanel.getByRole("group", { name: "Produção estimada de madeira" })).toHaveCount(0);

    await gotoView(page, "Análises");
    const cases = [
      [reservoir, "Reservatório"],
      [eucalyptus, "Eucalipto"],
    ] as const;
    for (const [plot, type] of cases) {
      await page.getByLabel("Filtrar por área").selectOption({ label: plot.name });
      const doneRows = page.getByRole("row").filter({ hasText: plot.name }).filter({ hasText: "Concluída" });
      await expect(doneRows).toHaveCount(1);
      await expect(doneRows.filter({ hasText: type })).toHaveCount(1);
      await expect(doneRows.filter({ hasText: "(referência)" })).toHaveCount(plot === eucalyptus ? 1 : 0);
    }
  });
});

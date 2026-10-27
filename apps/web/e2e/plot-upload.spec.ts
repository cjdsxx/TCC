import { expect, test } from "@playwright/test";

import { API_URL, createPlot, deletePlot, gotoView, makePng, selectPlotChip, uniqueName, type PlotDto } from "./helpers";

test.describe("Imagem do mês enviada para a área", () => {
  let reservoir: PlotDto;

  test.beforeEach(async ({ request }) => {
    reservoir = await createPlot(request, uniqueName("E2E Upload Reservatório"), "reservoir");
  });

  // Apagar a área apaga as análises dela
  test.afterEach(async ({ request }) => {
    await deletePlot(request, reservoir.id);
  });

  test("o upload fica vinculado à área, conclui e vira a leitura do mês", async ({ page, request }) => {
    await page.goto("/");
    await gotoView(page, "Mapa e áreas");
    const panel = await selectPlotChip(page, reservoir.name);

    const form = panel.getByRole("form", { name: "Enviar imagem do mês" });
    await form.getByLabel("Imagem do mês").setInputFiles({ name: "reservatorio-mes.png", mimeType: "image/png", buffer: makePng() });
    const created = page.waitForResponse((res) => res.request().method() === "POST" && res.url().endsWith("/api/analyses"));
    await form.getByRole("button", { name: "Enviar imagem do mês" }).click();
    const response = await created;
    expect(response.status(), await response.text()).toBe(202);
    const analysis = (await response.json()) as { id: string; type: string; plotId: string | null };
    expect(analysis.plotId).toBe(reservoir.id);
    expect(analysis.type).toBe("pool_capacity");
    await expect(form.getByRole("status")).toContainText("Imagem enviada");

    const recent = panel.getByRole("list", { name: "Últimas análises" });
    await expect(recent.getByRole("button", { name: /^Reservatório\s+Status: Concluída/ })).toBeVisible({ timeout: 60_000 });

    // A leitura entra no histórico mensal da área
    await expect
      .poll(async () => {
        const res = await request.get(`${API_URL}/api/plots/${reservoir.id}/insights`);
        const body = (await res.json()) as { byType: Record<string, { monthly?: { analysisId: string }[] }> };
        return body.byType.pool_capacity?.monthly?.some((m) => m.analysisId === analysis.id) ?? false;
      })
      .toBe(true);
    await expect(panel.getByRole("region", { name: "Este mês vs mês anterior" })).toBeVisible();
  });
});

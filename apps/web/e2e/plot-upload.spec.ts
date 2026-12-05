import { expect, test } from "@playwright/test";

import { API_URL, createPlot, deletePlot, gotoView, makePng, runPlotAnalysis, selectPlotChip, uniqueName, type PlotDto } from "./helpers";

interface AnalysisDto {
  readonly id: string;
  readonly type: string;
  readonly plotId: string | null;
  readonly imageUrl: string;
  readonly result: { readonly summary: { readonly value: number } } | null;
}

test.describe("Imagem do mês enviada para a área", () => {
  let reservoir: PlotDto;

  test.beforeEach(async ({ request }) => {
    reservoir = await createPlot(request, uniqueName("E2E Upload Reservatório"), "reservoir");
  });

  // Apagar a área apaga as análises dela
  test.afterEach(async ({ request }) => {
    await deletePlot(request, reservoir.id);
  });

  // A imagem do mês tem de cobrir o retângulo da área: é daí que o servidor tira o tamanho do pixel.
  // Uma imagem quadrada num reservatório de 159 × 73 m não passa do envio, e o motivo aparece no formulário.
  test("imagem fora da proporção do retângulo da área é recusada no envio, com o motivo", async ({ page, request }) => {
    await page.goto("/");
    await gotoView(page, "Mapa e áreas");
    const panel = await selectPlotChip(page, reservoir.name);

    const form = panel.getByRole("form", { name: "Enviar imagem do mês" });
    await form.getByLabel("Imagem do mês").setInputFiles({ name: "quadrada.png", mimeType: "image/png", buffer: makePng() });
    const created = page.waitForResponse((res) => res.request().method() === "POST" && res.url().endsWith("/api/analyses"));
    await form.getByRole("button", { name: "Enviar imagem do mês" }).click();
    expect((await created).status()).toBe(400);
    await expect(form.getByRole("alert")).toContainText("não tem a proporção do retângulo da área");

    const res = await request.get(`${API_URL}/api/analyses?plotId=${reservoir.id}`);
    expect((await res.json()) as unknown[]).toHaveLength(0);
  });

  // O caminho que antes terminava recusado: a imagem enviada chega ao adaptador com o contorno, a medida e o
  // tamanho do pixel da área. A imagem usada é a que a própria captura gravou, para o resultado ser conferível.
  test("imagem que cobre o retângulo da área conclui e vira a leitura mensal", async ({ page, request }) => {
    await page.goto("/");
    await gotoView(page, "Mapa e áreas");
    const panel = await selectPlotChip(page, reservoir.name);
    await runPlotAnalysis(panel, "Reservatório", 60_000);

    const listed = await request.get(`${API_URL}/api/analyses?plotId=${reservoir.id}`);
    const [captured] = (await listed.json()) as AnalysisDto[];
    if (!captured?.result) throw new Error("a leitura por satélite não concluiu");
    const image = await request.get(`${API_URL}${captured.imageUrl}`);
    expect(image.ok()).toBe(true);

    const form = panel.getByRole("form", { name: "Enviar imagem do mês" });
    await form.getByLabel("Imagem do mês").setInputFiles({ name: "reservatorio-mes.png", mimeType: "image/png", buffer: await image.body() });
    const created = page.waitForResponse((res) => res.request().method() === "POST" && res.url().endsWith("/api/analyses"));
    await form.getByRole("button", { name: "Enviar imagem do mês" }).click();
    const response = await created;
    expect(response.status(), await response.text()).toBe(202);
    const uploaded = (await response.json()) as AnalysisDto;
    expect(uploaded.plotId).toBe(reservoir.id);
    expect(uploaded.type).toBe("pool_capacity");
    await expect(form.getByRole("status")).toContainText("Imagem enviada");

    const recent = panel.getByRole("list", { name: "Últimas análises" });
    await expect(recent.getByRole("button", { name: /^Reservatório\s+Status: Concluída/ })).toHaveCount(2, { timeout: 60_000 });

    // A última análise concluída do mês é a leitura mensal: agora é a da imagem enviada
    const res = await request.get(`${API_URL}/api/plots/${reservoir.id}/insights`);
    const body = (await res.json()) as { byType: Record<string, { monthly?: { analysisId: string; value: number }[] }> };
    const monthly = body.byType.pool_capacity?.monthly ?? [];
    expect(monthly).toHaveLength(1);
    expect(monthly[0]?.analysisId).toBe(uploaded.id);
    // Mesma imagem, mesmo contorno: o volume difere só pelo arredondamento do tamanho do pixel
    const capturedVolume = captured.result.summary.value;
    expect(Math.abs((monthly[0]?.value ?? 0) - capturedVolume) / capturedVolume).toBeLessThan(0.05);
  });
});

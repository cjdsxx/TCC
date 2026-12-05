import { expect, test } from "@playwright/test";

import { API_URL, createPlot, deletePlot, gotoView, makePng, makeReservoirPng, selectPlotChip, uniqueName, uploadMonthImage, type PlotDto } from "./helpers";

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
    await form.getByLabel(/Data da imagem/).fill("2026-11-15");
    const created = page.waitForResponse((res) => res.request().method() === "POST" && res.url().endsWith("/api/analyses"));
    await form.getByRole("button", { name: "Enviar imagem do mês" }).click();
    expect((await created).status()).toBe(400);
    await expect(form.getByRole("alert")).toContainText("não tem a proporção do retângulo da área");

    const res = await request.get(`${API_URL}/api/analyses?plotId=${reservoir.id}`);
    expect((await res.json()) as unknown[]).toHaveLength(0);
  });

  // A imagem enviada chega ao adaptador com o contorno, a medida e o tamanho do pixel da área, e a data dela
  // decide o mês da leitura, mesmo enviada depois.
  test("imagem que cobre o retângulo da área conclui e vira a leitura do mês da data informada", async ({ page, request }) => {
    await page.goto("/");
    await gotoView(page, "Mapa e áreas");
    const panel = await selectPlotChip(page, reservoir.name);
    await uploadMonthImage(panel, { name: "reservatorio-out.png", buffer: makeReservoirPng() }, { typeLabel: "Reservatório", date: "2026-10-20", timeout: 60_000 });

    const res = await request.get(`${API_URL}/api/plots/${reservoir.id}/insights`);
    const body = (await res.json()) as { byType: Record<string, { monthly?: { month: string; value: number }[] }> };
    const monthly = body.byType.pool_capacity?.monthly ?? [];
    expect(monthly).toHaveLength(1);
    expect(monthly[0]?.month).toBe("2026-10");
    expect(monthly[0]?.value).toBeGreaterThan(0);
  });

  test("sem a data da imagem, o servidor recusa o envio para a área", async ({ request }) => {
    const res = await request.post(`${API_URL}/api/analyses`, {
      multipart: {
        type: "pool_capacity",
        plotId: reservoir.id,
        image: { name: "reservatorio.png", mimeType: "image/png", buffer: makeReservoirPng() },
      },
    });
    expect(res.status()).toBe(400);
    expect(((await res.json()) as { error: string }).error).toContain("data da imagem");
  });
});

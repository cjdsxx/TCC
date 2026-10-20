import { expect, test } from "@playwright/test";

import { deleteAnalysis, gotoView, makePng } from "./helpers";

test.describe("Upload de imagem própria", () => {
  let analysisId: string | null = null;

  test.afterEach(async ({ request }) => {
    if (analysisId) await deleteAnalysis(request, analysisId);
  });

  test("envia uma imagem própria de Reservatório e vê a análise concluída", async ({ page }) => {
    await page.goto("/");
    await gotoView(page, "Mapa e áreas");

    const upload = page.getByRole("region", { name: "Enviar imagem própria" });
    await upload.getByLabel("Tipo").selectOption({ label: "Reservatório" });
    await upload.getByLabel("Imagem").setInputFiles({ name: "reservatorio-e2e.png", mimeType: "image/png", buffer: makePng() });
    const created = page.waitForResponse((res) => res.request().method() === "POST" && res.url().endsWith("/api/analyses"));
    await upload.getByRole("button", { name: "Analisar imagem" }).click();
    analysisId = ((await (await created).json()) as { id: string }).id;

    await expect(page.getByRole("heading", { level: 1, name: "Análises" })).toBeVisible();
    const latest = page.getByRole("row").nth(1); // nth(0) é o cabeçalho
    await expect(latest).toContainText("Imagem avulsa");
    await expect(latest).toContainText("Reservatório");
    await expect(latest).toContainText("Concluída", { timeout: 60_000 });

    // Análise avulsa tem exclusão própria na UI (o afterEach cobre falha antes deste ponto)
    const detail = page.getByRole("region", { name: "Detalhe da análise" });
    await detail.getByRole("button", { name: "Excluir análise" }).click();
    await detail.getByRole("button", { name: "Confirmar exclusão" }).click();
    await expect(page.getByText("Selecione uma análise")).toBeVisible();
  });
});

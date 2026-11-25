import { expect, test } from "@playwright/test";

import { deleteAnalysis, gotoView, makePng } from "./helpers";

test.describe("Upload de imagem própria", () => {
  let analysisId: string | null = null;

  test.afterEach(async ({ request }) => {
    if (analysisId) await deleteAnalysis(request, analysisId);
  });

  // A análise avulsa não tem tamanho de pixel nem contorno de área: o adaptador de volume recusa.
  // O que se verifica aqui é o caminho comum da análise avulsa e a recusa chegando à tela com o motivo.
  test("envia uma imagem própria de Reservatório e vê a recusa do adaptador com o motivo", async ({ page }) => {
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
    await expect(latest).toContainText("Falhou", { timeout: 60_000 });

    const detail = page.getByRole("region", { name: "Detalhe da análise" });
    await expect(detail.getByRole("alert")).toContainText("A imagem chegou sem o tamanho do pixel e sem o contorno da área");

    // Análise avulsa tem exclusão própria na UI (o afterEach cobre falha antes deste ponto)
    await detail.getByRole("button", { name: "Excluir análise" }).click();
    await detail.getByRole("button", { name: "Confirmar exclusão" }).click();
    await expect(page.getByText("Selecione uma análise")).toBeVisible();
  });
});

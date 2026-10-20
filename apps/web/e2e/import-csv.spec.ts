import { expect, test } from "@playwright/test";

import { deletePlot, gotoView, listPlots, uniqueName } from "./helpers";

test.describe("Importar áreas por CSV", () => {
  const prefix = uniqueName("E2E CSV");
  const talhao = `${prefix} Talhão`;
  const reservatorio = `${prefix} Reservatório`;
  const incompleta = `${prefix} Incompleta`;

  test.afterEach(async ({ request }) => {
    const created = (await listPlots(request)).filter((p) => p.name.startsWith(prefix));
    await Promise.all(created.map((p) => deletePlot(request, p.id)));
  });

  test("pré-visualiza, cadastra as áreas válidas e mostra o resultado por área", async ({ page, request }) => {
    // Formato do Excel brasileiro: ponto e vírgula, decimal com vírgula, tipo com acento
    const csv = [
      "nome;tipo;latitude;longitude",
      `${talhao};eucalipto;-21,3150;-45,1180`,
      `${talhao};eucalipto;-21,3150;-45,1140`,
      `${talhao};eucalipto;-21,3185;-45,1140`,
      `${talhao};eucalipto;-21,3185;-45,1180`,
      `${reservatorio};Reservatório;-21,2950;-45,0920`,
      `${reservatorio};Reservatório;-21,2950;-45,0905`,
      `${reservatorio};Reservatório;-21,2962;-45,0900`,
      `${incompleta};eucalipto;-21,30;-45,10`,
    ].join("\r\n");

    await page.goto("/");
    await gotoView(page, "Mapa e áreas");
    await page.getByRole("button", { name: "Importar áreas (CSV)" }).click();
    const card = page.getByRole("region", { name: "Importar áreas (CSV)" });
    await expect(card.getByLabel("Exemplo de arquivo")).toContainText("nome;tipo;latitude;longitude");
    await card.getByLabel("Arquivo CSV").setInputFiles({ name: "areas.csv", mimeType: "text/csv", buffer: Buffer.from(csv, "utf8") });

    const preview = card.getByRole("table", { name: "Áreas encontradas no arquivo" });
    const row = (name: string) => preview.getByRole("row").filter({ has: page.getByRole("rowheader", { name, exact: true }) });
    await expect(row(talhao)).toContainText("Talhão de eucalipto");
    await expect(row(talhao)).toContainText("4");
    await expect(row(talhao)).toContainText("Pronta para cadastrar");
    await expect(row(reservatorio)).toContainText("Reservatório");
    await expect(row(reservatorio)).toContainText("3");
    await expect(row(incompleta)).toContainText("Com erro, não será cadastrada");
    await expect(row(incompleta)).toContainText("pelo menos 3 vértices");

    await card.getByRole("button", { name: "Cadastrar 2 áreas" }).click();
    await expect(card.getByRole("status")).toHaveText("2 de 2 áreas cadastradas. Elas já aparecem no mapa.");
    await expect(row(talhao)).toContainText("Cadastrada");
    await expect(row(reservatorio)).toContainText("Cadastrada");

    const chips = page.getByRole("list", { name: "Áreas cadastradas" });
    await expect(chips.getByRole("button", { name: talhao })).toBeVisible();

    const kinds = Object.fromEntries((await listPlots(request)).filter((p) => p.name.startsWith(prefix)).map((p) => [p.name, p.kind]));
    expect(kinds).toEqual({ [talhao]: "eucalyptus", [reservatorio]: "reservoir" });
  });
});

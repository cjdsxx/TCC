import { expect, test } from "@playwright/test";

import { deletePlot, gotoView, listPlots, plotPanel, uniqueName } from "./helpers";

const name = uniqueName("E2E Desenho");

// Apaga pelo nome mesmo se o teste falhar no meio: a área é criada pela tela, sem id conhecido de antemão
test.afterEach(async ({ request }) => {
  const created = (await listPlots(request)).filter((p) => p.name === name);
  await Promise.all(created.map((p) => deletePlot(request, p.id)));
});

test("desenha um reservatório no mapa e o salva com o tipo escolhido", async ({ page, request }) => {
  await page.goto("/");
  await gotoView(page, "Mapa e áreas");
  await page.getByRole("button", { name: "Desenhar área" }).click();

  const map = page.getByRole("application", { name: "Mapa das áreas" });
  const box = await map.boundingBox();
  if (!box) throw new Error("Mapa sem bounding box");
  // Quadrante inferior esquerdo: o formulário "Nova área" cobre o canto superior direito do mapa.
  const cx = box.x + box.width * 0.3;
  const cy = box.y + box.height * 0.6;
  const offsets: readonly (readonly [number, number])[] = [
    [-40, -40],
    [40, -40],
    [40, 40],
    [-40, 40],
  ];
  const counter = (n: number) => page.getByText(`Clique no mapa para marcar os vértices (${n})`);
  await expect(counter(0)).toBeVisible();
  for (const [i, [dx, dy]] of offsets.entries()) {
    await page.mouse.click(cx + dx, cy + dy);
    await expect(counter(i + 1)).toBeVisible();
  }

  const form = page.getByRole("form", { name: "Nova área" });
  await form.getByLabel("Nome").fill(name);
  await form.getByRole("radio", { name: "Reservatório" }).check();
  await form.getByRole("button", { name: "Salvar área" }).click();

  const panel = plotPanel(page, name);
  await expect(panel.getByRole("heading", { level: 2, name })).toBeVisible();
  await expect(panel.getByText("Reservatório", { exact: true })).toBeVisible();
  const created = (await listPlots(request)).find((p) => p.name === name);
  expect(created?.kind).toBe("reservoir");
});

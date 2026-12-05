// Avaliação analítica da interface web pelo Keystroke-Level Model (Card, Moran e Newell, 1980).
//
// O roteiro executa oito tarefas na plataforma de verdade e, para cada uma, conta as ações, conta
// uma rolagem sempre que o alvo está fora da tela, mede a espera pelo sistema quando há uma e soma
// os tempos dos operadores do modelo. Dois passos são contados sem ser executados com o mouse, porque
// acontecem fora da página: a escolha da opção numa lista nativa e a escolha do arquivo na janela do
// sistema operacional, com o arquivo à vista.
//
// O modelo prevê o tempo de EXECUÇÃO de um usuário treinado, que conhece o caminho e não erra. Ele
// não prevê o tempo de ler a tela nem de decidir o que fazer (a fonte chama essa parte de aquisição
// da tarefa). Por isso a tarefa que só pede leitura sai com zero ações e zero segundos de execução.
//
// Operadores e tempos, da Figura 1 do artigo original:
//   K  tecla ou botão: 0,28 s por tecla (digitador médio que não é secretário, 40 palavras por
//      minuto) e 0,20 s pelo aperto do botão do mouse que segue um apontar (nota do operador P)
//   P  apontar com o mouse para um alvo na tela: 1,10 s
//   H  levar a mão do mouse ao teclado, ou de volta: 0,40 s
//   M  preparação mental: 1,35 s
//   R  resposta do sistema: o tempo medido, contado só quando o usuário precisa esperar
// Onde entra o M, pelas regras da Figura 2: antes de todo apontar que escolhe um comando (regra 0);
// não antes do clique que segue o apontar (regra 1) nem antes de teclas e de alvos que são
// argumentos, como os dígitos de um número e a opção de uma lista (regra 0).
//
// Codificação de cada passo:
//   clique num comando (botão, aba, campo, lista)   M P K
//   clique numa opção (argumento)                   P K
//   rolagem até o alvo, como no exemplo da fonte
//   (apontar a barra de rolagem e apertar o botão)  M P K
//   trocar o valor do campo já clicado, com Ctrl+A
//   e os n caracteres do valor novo                 H 2K nK H
//   (o M dessa troca fica no clique do campo; a fonte o poria na tecla de comando, com o mesmo total)
//   esperar o sistema                               R(t medido)
//
// Uso, com o sistema no ar e os dados de demonstração recém-carregados, a partir de apps/web:
//   node ../../docs/artigo/apoio/tarefas-klm.mjs
// As tarefas mudam configurações e criam leituras: rode depois, para repor os dados do artigo,
//   docker compose exec api npm run seed -- --reset --hoje=2026-11-25
import { createRequire } from "node:module";
import { resolve } from "node:path";

const { chromium } = createRequire(resolve(process.cwd(), "x.js"))("@playwright/test");

const BASE = process.env.E2E_BASE_URL ?? "http://localhost:5174";
const CSV = resolve(process.cwd(), "../../docs/avaliacao/talhao-teste.csv");
const VIEWPORT = { width: 1366, height: 768 }; // área da página, sem as barras do navegador
const T = { K: 0.28, B: 0.2, P: 1.1, H: 0.4, M: 1.35 };

const navegador = await chromium.launch();
const pagina = await navegador.newPage({ viewport: VIEWPORT, locale: "pt-BR" });

/** Contadores da tarefa em curso. */
let c;
const zerar = () => (c = { M: 0, P: 0, B: 0, K: 0, H: 0, R: 0, cliques: 0, teclas: 0, rolagens: 0 });

async function foraDaTela(alvo) {
  const caixa = await alvo.boundingBox();
  if (!caixa) return true;
  return caixa.y < 0 || caixa.y + caixa.height > VIEWPORT.height;
}

/** Rolagem até um alvo fora da tela: M P K, como a fonte codifica o uso da barra de rolagem. */
async function rolarSePreciso(alvo) {
  if (!(await foraDaTela(alvo))) return;
  c.rolagens += 1;
  c.M += 1;
  c.P += 1;
  c.B += 1;
}

/** Clique num comando: M P K. */
async function clicar(alvo) {
  await alvo.waitFor();
  await rolarSePreciso(alvo);
  c.M += 1;
  c.P += 1;
  c.B += 1;
  c.cliques += 1;
  await alvo.click();
}

/** Trocar o valor do campo já clicado: mão no teclado, Ctrl+A, o valor novo, mão no mouse (H 2K nK H). */
async function trocarValor(texto) {
  c.H += 2;
  c.K += 2 + texto.length;
  c.teclas += 2 + texto.length;
  await pagina.keyboard.press("Control+A");
  await pagina.keyboard.type(texto);
}

/** Escolher uma opção numa lista nativa: clique na lista (M P K) e clique na opção (P K). */
async function escolher(lista, rotulo) {
  await lista.waitFor();
  await rolarSePreciso(lista);
  c.M += 1;
  c.P += 2;
  c.B += 2;
  c.cliques += 2;
  await lista.selectOption({ label: rotulo });
}

/** Escolher um arquivo: clique no campo (M P K) e duplo clique no arquivo, na janela do sistema operacional (P K K). */
async function escolherArquivo(campo, caminho) {
  await campo.waitFor();
  await rolarSePreciso(campo);
  c.M += 1;
  c.P += 2;
  c.B += 3;
  c.cliques += 3;
  await campo.setInputFiles(caminho);
}

const menu = (nome) => pagina.getByRole("navigation", { name: "Seções" }).getByRole("button", { name: nome });
const painel = (nome) => pagina.getByRole("region", { name: `Área ${nome}` });
const verArea = (nome) => pagina.getByRole("button", { name: `Ver ${nome}`, exact: true }).first();

async function inicio() {
  await pagina.goto(BASE);
  await pagina.getByRole("heading", { level: 1, name: "Painel" }).waitFor();
  await pagina.getByRole("table", { name: "Talhões de eucalipto" }).waitFor();
}

async function ajustar(nomeDaArea, rotuloDoCampo, valor) {
  await clicar(verArea(nomeDaArea));
  const p = painel(nomeDaArea);
  // Espera a seção da área carregar: antes disso ela é curta, o botão cabe na tela e a rolagem deixaria de ser contada
  await p.getByRole("region", { name: "Este mês vs mês anterior" }).waitFor();
  await clicar(p.getByRole("button", { name: "Configurações da área" }));
  await clicar(p.getByLabel(rotuloDoCampo));
  await trocarValor(valor);
  const salvo = pagina.waitForResponse((r) => r.request().method() === "PATCH" && r.ok());
  await clicar(p.getByRole("button", { name: "Salvar configurações" }));
  // Confere que o valor antigo saiu e o novo entrou
  const gravado = Object.values((await (await salvo).json()).settings);
  if (!gravado.includes(Number(valor))) throw new Error(`${nomeDaArea}: esperava gravar ${valor}, gravou ${JSON.stringify(gravado)}`);
}

/** Texto do bloco "Este mês vs mês anterior" da área aberta, lido no navegador. */
const comparacaoDoMes = (nomeDaArea) =>
  pagina.evaluate((nome) => {
    const area = [...document.querySelectorAll("section")].find((s) => s.getAttribute("aria-label") === `Área ${nome}`);
    return area?.querySelector('section[aria-label="Este mês vs mês anterior"]')?.innerText ?? null;
  }, nomeDaArea);

/**
 * Pede a leitura e mede, na tela, a espera até o resultado aparecer: a leitura do mês muda para o número
 * novo ou, quando o adaptador devolve uma referência (que desde 4/12/2026 fica fora da leitura mensal),
 * a área mostra o aviso da referência.
 */
async function novaLeitura(nomeDaArea) {
  await clicar(verArea(nomeDaArea));
  const p = painel(nomeDaArea);
  await p.getByRole("region", { name: "Este mês vs mês anterior" }).waitFor();
  const antes = await comparacaoDoMes(nomeDaArea);
  await clicar(p.getByRole("button", { name: "Nova leitura" }));
  const t0 = Date.now();
  await pagina.waitForFunction(
    ([nome, textoAntes]) => {
      const area = [...document.querySelectorAll("section")].find((s) => s.getAttribute("aria-label") === `Área ${nome}`);
      const agora = area?.querySelector('section[aria-label="Este mês vs mês anterior"]')?.innerText ?? null;
      const aviso = area?.querySelector('[role="note"]')?.innerText ?? "";
      return (agora !== null && agora !== textoAntes) || aviso.includes("devolveu uma referência");
    },
    [nomeDaArea, antes],
    { timeout: 60_000, polling: 50 },
  );
  c.R = (Date.now() - t0) / 1000;
}

const tarefas = [
  ["T1", "talhão", "Ver qual talhão exige atenção e o que fazer", async () => {
    await pagina.getByText("Avaliar replantio nas falhas").waitFor(); // já está na primeira tela
  }],
  ["T2", "reservatório", "Ver qual reservatório está crítico e o que fazer", async () => {
    await clicar(pagina.getByRole("tab", { name: /Reservatórios/ }));
    await pagina.getByText("Reduzir irrigação ou planejar captação").first().waitFor();
  }],
  ["T3", "talhão", "Mudar a densidade planejada de um talhão", async () => {
    await ajustar("Talhão 7", "Densidade planejada (árvores/ha)", "1450");
  }],
  ["T4", "reservatório", "Mudar o consumo diário de um reservatório", async () => {
    await clicar(pagina.getByRole("tab", { name: /Reservatórios/ }));
    await ajustar("Reservatório Baixada", "Consumo diário de irrigação (m³/dia)", "30");
  }],
  ["T5", "talhão", "Pedir uma nova leitura de um talhão e ver o resultado", async () => {
    await novaLeitura("Talhão 12");
  }],
  ["T6", "reservatório", "Pedir uma nova leitura de um reservatório e ver o resultado", async () => {
    await clicar(pagina.getByRole("tab", { name: /Reservatórios/ }));
    await novaLeitura("Reservatório Sede");
  }],
  ["T7", "os dois", "Cadastrar uma área por planilha", async () => {
    await clicar(menu("Mapa e áreas"));
    await clicar(pagina.getByRole("button", { name: "Importar áreas (CSV)" }));
    const cartao = pagina.getByRole("region", { name: "Importar áreas (CSV)" });
    await escolherArquivo(cartao.getByLabel("Arquivo CSV"), CSV);
    await clicar(cartao.getByRole("button", { name: "Cadastrar 1 área" }));
    await cartao.getByRole("status").waitFor();
  }],
  ["T8", "os dois", "Achar no histórico a análise mais antiga de uma área", async () => {
    await clicar(menu("Análises"));
    await escolher(pagina.getByLabel("Filtrar por área"), "Reservatório Córrego Fundo");
    const linhas = pagina.getByRole("row");
    await linhas.nth(8).waitFor(); // cabeçalho + oito leituras
    await rolarSePreciso(linhas.nth(8));
  }],
];

const linhas = [];
for (const [id, tipo, nome, executar] of tarefas) {
  await inicio();
  zerar();
  await executar();
  const tempo = c.M * T.M + c.P * T.P + c.B * T.B + c.K * T.K + c.H * T.H + c.R;
  linhas.push({ id, tipo, nome, ...c, R: Number(c.R.toFixed(2)), tempo: Number(tempo.toFixed(1)) });
}

// Desfaz o cadastro da T7, para não deixar a área de teste na plataforma
const areas = await (await fetch("http://localhost:3000/api/plots")).json();
for (const area of areas.filter((a) => a.name === "Talhão Teste")) {
  await fetch(`http://localhost:3000/api/plots/${area.id}`, { method: "DELETE" });
}
await navegador.close();

console.log(`Área de página de ${VIEWPORT.width} x ${VIEWPORT.height} px. Cada rolagem conta como M P K, fora da coluna de cliques. Tempos dos operadores, em s: M ${T.M}, P ${T.P}, botão ${T.B}, tecla ${T.K}, H ${T.H}.`);
console.log("id | tipo de área | tarefa | cliques | teclas | rolagens | M | P | H | R medido (s) | tempo de execução previsto (s)");
for (const l of linhas) {
  console.log(`${l.id} | ${l.tipo} | ${l.nome} | ${l.cliques} | ${l.teclas} | ${l.rolagens} | ${l.M} | ${l.P} | ${l.H} | ${l.R} | ${l.tempo}`);
}

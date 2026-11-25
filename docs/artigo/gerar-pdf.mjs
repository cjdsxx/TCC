// Gera o PDF de um arquivo markdown desta pasta: hoje, o roteiro e a versão ABNT guardada em apoio/.
// O artigo em si é LaTeX (artigo.tex, modelo IEEEtran) e se compila com compilar.sh.
// Formato: A4, fonte tamanho 12, espaçamento simples, margens de 3 cm (superior e esquerda)
// e 2 cm (inferior e direita), como pede a ABNT NBR 6022:2018 com a convenção da NBR 14724.
//
// Uso, a partir de apps/web (onde o Playwright está instalado):
//   node ../../docs/artigo/gerar-pdf.mjs ../../docs/artigo/roteiro-para-escrever.md
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const { chromium } = createRequire(resolve(process.cwd(), "x.js"))("@playwright/test");

const entrada = resolve(process.argv[2] ?? "");
if (!entrada.endsWith(".md")) throw new Error("Informe o arquivo .md a converter");
const saida = entrada.replace(/\.md$/, ".pdf");
const temporario = resolve(dirname(entrada), "_impressao.html");

// ponytail: conversor do subconjunto de markdown usado nos textos desta pasta (títulos, parágrafos,
// listas simples, tabelas, citação, bloco de código, negrito, itálico, código, link e HTML cru).
// Não escapa HTML: os arquivos são do próprio autor. Trocar por uma biblioteca se o uso crescer.
function emLinha(texto) {
  return texto
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*\s][^*]*)\*/g, "<em>$1</em>")
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2">$1</a>');
}

function tabela(linhas) {
  const celulas = (linha) => linha.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
  const alinhamento = celulas(linhas[1]).map((c) => (c.endsWith(":") ? ' style="text-align:right"' : ""));
  const fileira = (linha, marca) =>
    `<tr>${celulas(linha).map((c, i) => `<${marca}${alinhamento[i] ?? ""}>${emLinha(c)}</${marca}>`).join("")}</tr>`;
  return `<table><thead>${fileira(linhas[0], "th")}</thead><tbody>${linhas.slice(2).map((l) => fileira(l, "td")).join("")}</tbody></table>`;
}

function lista(linhas, marca, padrao) {
  const itens = [];
  for (const linha of linhas) {
    if (padrao.test(linha)) itens.push(linha.replace(padrao, ""));
    else itens[itens.length - 1] += ` ${linha.trim()}`;
  }
  return `<${marca}>${itens.map((i) => `<li>${emLinha(i)}</li>`).join("")}</${marca}>`;
}

function bloco(texto) {
  const linhas = texto.split("\n");
  const primeira = linhas[0];
  if (primeira.startsWith("```")) return `<pre><code>${linhas.slice(1, -1).join("\n").replace(/&/g, "&amp;").replace(/</g, "&lt;")}</code></pre>`;
  if (primeira.startsWith("<")) return texto;
  const titulo = /^(#{1,3}) (.*)$/.exec(primeira);
  if (titulo) return `<h${titulo[1].length}>${emLinha(titulo[2])}</h${titulo[1].length}>`;
  if (linhas.length > 1 && linhas.every((l) => l.trim().startsWith("|"))) return tabela(linhas);
  if (/^[-*] /.test(primeira)) return lista(linhas, "ul", /^[-*] /);
  if (/^\d+\. /.test(primeira)) return lista(linhas, "ol", /^\d+\. /);
  if (primeira.startsWith("> ")) return `<blockquote><p>${emLinha(linhas.map((l) => l.replace(/^> ?/, "")).join(" "))}</p></blockquote>`;
  return `<p>${emLinha(linhas.join(" "))}</p>`;
}

function paraHtml(markdown) {
  // Blocos separados por linha em branco; um bloco de código cercado por ``` fica inteiro
  const blocos = [];
  let atual = [];
  let emCodigo = false;
  for (const linha of markdown.replace(/\r\n/g, "\n").split("\n")) {
    if (linha.startsWith("```")) emCodigo = !emCodigo;
    if (linha.trim() === "" && !emCodigo) {
      if (atual.length > 0) blocos.push(atual.join("\n"));
      atual = [];
    } else atual.push(linha);
  }
  if (atual.length > 0) blocos.push(atual.join("\n"));
  return blocos.map(bloco).join("\n");
}

const css = `
  body { font-family: "Times New Roman", Times, serif; font-size: 12pt; line-height: 1.2; text-align: justify; margin: 0; }
  p { margin: 0 0 6pt; text-indent: 1.25cm; }
  ul, ol { margin: 0 0 6pt; padding-left: 1.25cm; }
  li { margin-bottom: 3pt; }
  h1, h2, h3 { font-size: 12pt; text-align: left; break-after: avoid; }
  h1 { font-size: 14pt; margin: 0 0 6pt; }
  h1.titulo { text-align: center; }
  h2 { text-transform: uppercase; margin: 14pt 0 6pt; }
  h2.centro { text-align: center; }
  h3 { margin: 10pt 0 6pt; }
  .titulo-en { text-align: center; font-style: italic; text-indent: 0; }
  .autor { text-align: right; text-indent: 0; margin: 6pt 0; }
  .resumo, .chaves, .datas { text-indent: 0; }
  .chaves { margin-bottom: 8pt; }
  .resumo { margin-bottom: 3pt; }
  .nota-autor { font-size: 10pt; text-align: left; border-top: 0.5pt solid #000; margin: 6pt 0 4pt; padding-top: 2pt; }
  figure { margin: 8pt 0 10pt; text-align: center; break-inside: avoid; }
  figure img { max-width: 100%; }
  .titulo-ilustracao, .fonte { font-size: 10pt; text-indent: 0; text-align: center; }
  .titulo-ilustracao { margin: 10pt 0 3pt; break-after: avoid; }
  .fonte { margin: 3pt 0 10pt; }
  /* A tabela pode quebrar entre linhas (tabela longa não empurra meia página em branco); a linha, não. */
  table { width: 100%; border-collapse: collapse; font-size: 10pt; text-align: left;
          border-top: 1pt solid #000; border-bottom: 1pt solid #000; }
  thead { display: table-header-group; }
  tr { break-inside: avoid; }
  th { border-bottom: 0.5pt solid #000; }
  th, td { padding: 2.5pt 5pt; vertical-align: top; }
  code { font-family: "Courier New", monospace; font-size: 11pt; }
  pre { font-size: 10pt; text-align: left; white-space: pre-wrap; border: 0.5pt solid #999; padding: 6pt; break-inside: avoid; }
  pre code { font-size: 10pt; }
  blockquote { margin: 6pt 0 6pt 1.25cm; }
  blockquote p { text-indent: 0; }
  a { color: inherit; text-decoration: none; }
  mark { background: #fff3a3; }
  .referencias p { text-indent: 0; text-align: left; margin-bottom: 1.2em; overflow-wrap: anywhere; }
  .guia p { text-indent: 0; }
`;

const corpo = paraHtml(readFileSync(entrada, "utf8"));
const classe = corpo.includes('class="titulo"') ? "" : ' class="guia"';
writeFileSync(
  temporario,
  `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><style>${css}</style></head><body${classe}>${corpo}</body></html>`,
);

const navegador = await chromium.launch();
try {
  const pagina = await navegador.newPage();
  await pagina.goto(pathToFileURL(temporario).href);
  await pagina.pdf({
    path: saida,
    format: "A4",
    margin: { top: "3cm", left: "3cm", right: "2cm", bottom: "2cm" },
    printBackground: true,
    displayHeaderFooter: true,
    headerTemplate:
      '<div style="width:100%; font-family:Times New Roman, serif; font-size:10pt; text-align:right; padding-right:2cm;"><span class="pageNumber"></span></div>',
    footerTemplate: "<div></div>",
  });
} finally {
  await navegador.close();
  rmSync(temporario, { force: true });
}

const paginas = (readFileSync(saida, "latin1").match(/\/Type\s*\/Page\b/g) ?? []).length;
console.log(`${saida} (${paginas} páginas)`);

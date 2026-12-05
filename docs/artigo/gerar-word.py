"""Gera artigo.docx a partir de artigo.tex, no formato do modelo IEEE de conferência (A4, duas colunas).

Uso, a partir de docs/artigo:  python gerar-word.py [destino.docx] [--conferir]
Precisa de Docker (imagens tcc-latex, a mesma do compilar.sh, e pandoc/core) e de python-docx e PyMuPDF.
Feche o artigo.docx no Word antes: o Windows não deixa gravar por cima de arquivo aberto.
--conferir abre o resultado no Word instalado, sem janela, e informa as páginas e os vãos em branco.

Caminho: o LaTeX compila uma vez para dar a numeração (seções, figuras, tabelas, citações) e a lista
de referências já no estilo IEEE; o texto vai para o pandoc com esses números escritos; o python-docx
aplica as medidas do modelo (margens, colunas, fontes, tabelas, figuras largas em uma coluna).
"""
from __future__ import annotations

import re
import subprocess
import sys
import tempfile
from dataclasses import dataclass, field
from pathlib import Path

RAIZ = Path(__file__).resolve().parent
MARCA = "@@"


# --------------------------------------------------------------------------- leitura do LaTeX
def grupo(s: str, i: int) -> tuple[str, int]:
    """s[i] é '{'. Devolve o conteúdo do grupo e o índice depois da chave que o fecha."""
    if s[i] != "{":
        raise ValueError(f"esperava '{{' em {s[i:i + 30]!r}")
    nivel, j = 0, i
    while j < len(s):
        c = s[j]
        if c == "\\":
            j += 2
            continue
        if c == "{":
            nivel += 1
        elif c == "}":
            nivel -= 1
            if nivel == 0:
                return s[i + 1:j], j + 1
        j += 1
    raise ValueError(f"grupo sem fecho em {s[i:i + 40]!r}")


def romano(n: int) -> str:
    pares = [(10, "X"), (9, "IX"), (5, "V"), (4, "IV"), (1, "I")]
    out = ""
    for valor, letra in pares:
        while n >= valor:
            out += letra
            n -= valor
    return out


def uma_linha(s: str) -> str:
    return " ".join(s.split())


@dataclass
class Tabela:
    larga: bool
    colunas: list[tuple[str, float | None]]  # (alinhamento, fração da largura ou None)
    linhas_de_cabecalho: int
    regras: list[int]  # índices de linha com um fio acima
    tem_nota: bool


@dataclass
class Figura:
    larga: bool
    imagens: list[float]  # largura de cada imagem, em fração da largura de texto da página


@dataclass
class Plano:
    """O que o pandoc não leva para o Word e a formatação repõe."""
    titulo: str = ""
    autores: list[tuple[str, list[str]]] = field(default_factory=list)
    tabelas: list[Tabela] = field(default_factory=list)
    figuras: list[Figura] = field(default_factory=list)


def ler_aux(aux: str) -> tuple[dict[str, str], dict[str, int]]:
    rotulos = {}
    for m in re.finditer(r"\\newlabel\{([^}]+)\}\{\{((?:\\mbox\s*\{[^}]*\})|[^{}]*)\}", aux):
        valor = re.sub(r"\\mbox\s*\{([^}]*)\}", r"\1", m.group(2))
        rotulos[m.group(1)] = valor
    citacoes = {m.group(1): int(m.group(2)) for m in re.finditer(r"\\bibcite\{([^}]+)\}\{(\d+)\}", aux)}
    return rotulos, citacoes


def ler_frente(tex: str, plano: Plano) -> dict[str, str]:
    """Título, autores, resumos e palavras-chave, que o modelo IEEE monta com comandos próprios."""
    titulo, _ = grupo(tex, tex.index(r"\title{") + len(r"\title"))
    plano.titulo = uma_linha(titulo)
    for m in re.finditer(r"\\IEEEauthorblockN\{([^}]*)\}\s*\\IEEEauthorblockA\{([^}]*)\}", tex):
        linhas = [uma_linha(x) for x in m.group(2).split(r"\\")]
        plano.autores.append((uma_linha(m.group(1)), linhas))
    resumos = re.findall(r"\\begin\{abstract\}(.*?)\\end\{abstract\}", tex, re.S)
    chaves = re.findall(r"\\begin\{IEEEkeywords\}(.*?)\\end\{IEEEkeywords\}", tex, re.S)
    if len(resumos) != 2 or len(chaves) != 2 or len(plano.autores) != 2:
        raise ValueError("esperava dois autores, dois resumos e duas listas de palavras-chave")
    return {"RESUMO": resumos[0], "PALAVRAS": chaves[0], "ABSTRACT": resumos[1], "KEYWORDS": chaves[1]}


def numerar_titulos(corpo: str) -> str:
    sec = sub = 0
    out, pos = [], 0
    for m in re.finditer(r"\\(section|subsection)(\*?)\{", corpo):
        titulo, fim = grupo(corpo, m.end() - 1)
        if m.group(2):
            novo = uma_linha(titulo)
        elif m.group(1) == "section":
            sec, sub = sec + 1, 0
            novo = f"{romano(sec)}. {uma_linha(titulo)}"
        else:
            sub += 1
            novo = f"{chr(ord('A') + sub - 1)}. {uma_linha(titulo)}"
        out.append(corpo[pos:m.start()] + "\\" + m.group(1) + "*{" + novo + "}")
        pos = fim
    return "".join(out) + corpo[pos:]


def ler_colunas(spec: str) -> list[tuple[str, float | None]]:
    cols: list[tuple[str, float | None]] = []
    i = 0
    while i < len(spec):
        c = spec[i]
        if c in "@>":
            _, i = grupo(spec, i + 1)
        elif c in "lcr":
            cols.append((c, None))
            i += 1
        elif c == "p":
            arg, i = grupo(spec, i + 1)
            m = re.match(r"([0-9.]+)\\(?:textwidth|columnwidth|linewidth)", arg)
            if not m:
                raise ValueError(f"largura de coluna que não sei ler: {arg}")
            cols.append(("l", float(m.group(1))))
        else:
            i += 1
    return cols


def tratar_tabela(miolo: str, larga: bool, numero: int, plano: Plano) -> str:
    i = miolo.index(r"\caption{") + len(r"\caption")
    legenda, _ = grupo(miolo, i)
    ini = miolo.index(r"\begin{tabular}") + len(r"\begin{tabular}")
    spec, depois_spec = grupo(miolo, ini)
    fim = miolo.index(r"\end{tabular}")
    conteudo = miolo[depois_spec:fim]
    resto = miolo[fim + len(r"\end{tabular}"):]
    nota = re.search(r"\\scriptsize\s*(.+)", resto, re.S)

    colunas = ler_colunas(spec)
    conteudo = conteudo.replace(r"\toprule", "").replace(r"\bottomrule", "")
    linhas, regras, cabecalho = [], [], None
    for bruto in re.split(r"\\\\", conteudo):
        linha = bruto.strip()
        while True:
            m = re.match(r"\\(midrule|cmidrule(?:\([a-z]*\))?\{[^}]*\})\s*", linha)
            if not m:
                break
            if m.group(1) == "midrule":
                if cabecalho is None:
                    cabecalho = len(linhas)
                else:
                    regras.append(len(linhas))
            linha = linha[m.end():]
        if linha:
            linhas.append(linha)
    plano.tabelas.append(Tabela(larga, colunas, cabecalho or 1, regras, bool(nota)))

    spec_simples = "".join(a if f is None else f"p{{{f}\\linewidth}}" for a, f in colunas)
    corpo = " \\\\\n".join(linhas[:cabecalho or 1]) + " \\\\\n\\midrule\n" + " \\\\\n".join(linhas[cabecalho or 1:])
    out = (f"\\begin{{table}}\n\\caption{{Tabela {romano(numero)}{MARCA}{uma_linha(legenda)}}}\n"
           f"\\begin{{tabular}}{{{spec_simples}}}\n\\toprule\n{corpo} \\\\\n\\bottomrule\n\\end{{tabular}}\n\\end{{table}}\n")
    if nota:
        out += f"\n{MARCA}NOTA{MARCA}{uma_linha(nota.group(1))}\n"
    return out


def tratar_figura(miolo: str, larga: bool, numero: int, plano: Plano) -> str:
    miolo = re.sub(
        r"\\begin\{minipage\}\[t\]\{([0-9.]+)\\textwidth\}\s*\\centering\s*(?:\\vspace\{0pt\}\s*)?"
        r"\\includegraphics\[width=\\linewidth\]\{([^}]+)\}\s*\\end\{minipage\}",
        r"\\includegraphics[width=\1\\textwidth]{\2}", miolo)
    miolo = re.sub(r"\\hspace\{[^}]*\}|\\hfill\b", "~~", miolo)
    imagens: list[float] = []

    def imagem(m: re.Match[str]) -> str:
        imagens.append(float(m.group(1)))
        return f"\\includegraphics{{img/{m.group(2)}.png}}"

    miolo = re.sub(r"\\includegraphics\[width=([0-9.]+)\\textwidth\]\{([^}]+)\}", imagem, miolo)
    if r"\includegraphics[" in miolo:
        raise ValueError("figura com largura que não sei ler")
    i = miolo.index(r"\caption{")
    legenda, fim = grupo(miolo, i + len(r"\caption"))
    miolo = miolo[:i] + f"\\caption{{Figura~{numero}. {uma_linha(legenda)}}}" + miolo[fim:]
    miolo = re.sub(r"\\(footnotesize|centering)\b", "", miolo)
    plano.figuras.append(Figura(larga, imagens))
    return f"\\begin{{figure}}{miolo}\\end{{figure}}\n"


def tratar_flutuantes(corpo: str, plano: Plano) -> str:
    out, pos, n = [], 0, {"figure": 0, "table": 0}
    for m in re.finditer(r"\\begin\{(figure|table)(\*?)\}(?:\[[^\]]*\])?", corpo):
        tipo, larga = m.group(1), bool(m.group(2))
        fecho = f"\\end{{{tipo}{m.group(2)}}}"
        fim = corpo.index(fecho, m.end())
        miolo = corpo[m.end():fim]
        n[tipo] += 1
        novo = (tratar_tabela if tipo == "table" else tratar_figura)(miolo, larga, n[tipo], plano)
        out.append(corpo[pos:m.start()] + "\n" + novo + "\n")
        pos = fim + len(fecho)
    return "".join(out) + corpo[pos:]


def numerar_equacoes(corpo: str) -> str:
    n = 0

    def troca(m: re.Match[str]) -> str:
        nonlocal n
        n += 1
        return f"\\begin{{equation*}}{m.group(1).rstrip()} \\qquad ({n})\n\\end{{equation*}}"

    return re.sub(r"\\begin\{equation\}(.*?)\\end\{equation\}", troca, corpo, flags=re.S)


def simplificar_matematica(corpo: str) -> str:
    """Número, sinal e símbolo solto viram texto, para sair na fonte do texto e não na de fórmula."""
    def troca(m: re.Match[str]) -> str:
        x = m.group(1)
        if x == r"^\dagger":
            return r"\textsuperscript{†}"
        if x in ("-", r"\div") or re.fullmatch(r"[+-]?[0-9]+(\{,\}[0-9]+)?(\\%|\^\\circ)?", x):
            return x.replace("{,}", ",").replace("-", "−").replace(r"^\circ", "°").replace(r"\div", "÷")
        return m.group(0)

    return re.sub(r"\$([^$]+)\$", troca, corpo)


def ler_referencias(bbl: str, citacoes: dict[str, int]) -> str:
    partes = re.split(r"\\bibitem\{([^}]+)\}", bbl.split(r"\end{thebibliography}")[0])
    out = []
    for chave, texto in zip(partes[1::2], partes[2::2]):
        texto = re.sub(r"\\(BIBentryALTinterwordspacing|BIBentrySTDinterwordspacing|newblock)\b", "", texto)
        texto = re.sub(r"\\hskip 1em plus 0.5em minus 0.4em\\relax", " ", uma_linha(texto))
        out.append(f"{MARCA}REF{MARCA}[{citacoes[chave]}]{MARCA}TAB{MARCA}{texto}")
    return "\n\n".join(out)


def preparar(tex: str, aux: str, bbl: str) -> tuple[str, Plano]:
    plano = Plano()
    rotulos, citacoes = ler_aux(aux)
    tex = re.sub(r"(?m)^[ \t]*%.*\n", "", tex)
    frente = ler_frente(re.sub(r"(?m)(?<!\\)%.*$", "", tex), plano)

    corpo = tex[tex.index(r"\section{"):tex.index(r"\balance")]
    corpo = re.sub(r"\\multicolumn\{(\d+)\}\{@\{\}([lcr])\}", r"\\multicolumn{\1}{\2}", corpo)
    corpo = simplificar_matematica(corpo)
    corpo = tratar_flutuantes(corpo, plano)
    corpo = numerar_equacoes(corpo)
    corpo = numerar_titulos(corpo)
    corpo = re.sub(r"\\label\{[^}]*\}", "", corpo)
    corpo = re.sub(r"\\eqref\{([^}]+)\}", lambda m: f"({rotulos[m.group(1)]})", corpo)
    corpo = re.sub(r"\\ref\{([^}]+)\}", lambda m: rotulos[m.group(1)], corpo)
    corpo = re.sub(
        r"\\cite\{([^}]+)\}",
        lambda m: ", ".join(f"[{n}]" for n in sorted(citacoes[k.strip()] for k in m.group(1).split(","))),
        corpo)

    macros = "\n".join(l for l in tex.splitlines() if l.startswith(r"\newcommand{\m") or l.startswith(r"\newcommand{\rotulo"))
    marcados = "\n\n".join(f"{MARCA}{nome}{MARCA}{uma_linha(texto)}" for nome, texto in frente.items())
    doc = (f"\\documentclass{{article}}\n{macros}\n\\begin{{document}}\n\n{MARCA}TITULO{MARCA}{plano.titulo}\n\n"
           f"{marcados}\n\n{corpo}\n\n\\section*{{Referências}}\n\n{ler_referencias(bbl, citacoes)}\n\n\\end{{document}}\n")
    return doc, plano


# --------------------------------------------------------------------------- Docker
def docker(*args: str) -> None:
    r = subprocess.run(["docker", *args], capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode != 0:
        raise RuntimeError(f"docker {' '.join(args[:6])}...\n{r.stdout[-2000:]}\n{r.stderr[-2000:]}")
    if r.stderr.strip():
        print(r.stderr.strip(), file=sys.stderr)


def compilar_latex(tmp: Path) -> None:
    docker("run", "--rm", "-v", f"{RAIZ}:/artigo:ro", "-v", f"{tmp}:/saida", "tcc-latex", "sh", "-c",
           "cp -r /artigo /tmp/a && cd /tmp/a && latexmk -pdf -interaction=nonstopmode -halt-on-error "
           "-outdir=/tmp/b artigo.tex >/tmp/b.out 2>&1 && cp /tmp/b/artigo.aux /tmp/b/artigo.bbl /saida/")


def rodar_pandoc(tmp: Path) -> None:
    docker("run", "--rm", "-v", f"{RAIZ}:/artigo:ro", "-v", f"{tmp}:/saida", "pandoc/core:latest",
           "-f", "latex", "-t", "docx", "--resource-path=/saida:/artigo", "-o", "/saida/bruto.docx", "/saida/pre.tex")


def exportar_diagrama(tmp: Path) -> None:
    """O Word não lê PDF como figura: os diagramas (arquitetura e estados) vão como PNG de 400 pontos por polegada."""
    import fitz

    (tmp / "img").mkdir(exist_ok=True)
    for nome in ("arquitetura", "estados"):
        pagina = fitz.open(RAIZ / "img" / f"{nome}.pdf")[0]
        pagina.get_pixmap(dpi=400).save(tmp / "img" / f"{nome}.png")


# --------------------------------------------------------------------------- formatação do Word
# Medidas do modelo IEEE de conferência em A4, as mesmas do PDF (em milímetros).
PAGINA = (210.0, 297.0)
MARGEM = {"top": 19.0, "bottom": 43.0, "left": 14.3, "right": 14.3}
VAO = 4.2
LARGURA = PAGINA[0] - MARGEM["left"] - MARGEM["right"]
COLUNA = (LARGURA - VAO) / 2
SERIFA, MONO = "Times New Roman", "Courier New"
EMU_POR_MM = 36000
M_NS = "{http://schemas.openxmlformats.org/officeDocument/2006/math}"
XML_SPACE = "{http://www.w3.org/XML/1998/namespace}space"

# Figura ou tabela que não cabe no resto da página: o Word leva junto o parágrafo em que ela está presa
# e deixa a coluna em branco, onde o LaTeX seguiria com o texto. Aqui se diz quantos parágrafos de texto
# cada uma desce, para ficar presa a um parágrafo que já começa na página seguinte.
# ponytail: ajuste manual, válido para o texto de 05/12/2026. Se o texto mudar e aparecer um vão,
# rode com --conferir e reajuste; automatizar pede ler a paginação do Word a cada tentativa.
ADIAR: dict[str, int] = {"Tabela II": 2, "Tabela V": 3, "Figura 2": 4, "Tabela VI": 4, "Tabela VII": 6, "Figura 3": 9, "Figura 4": 14, "Figura 5": 14, "Tabela VIII": 3, "Tabela IX": 4, "Tabela X": 3, "Tabela XI": 3, "Tabela XII": 3}


def formatar(bruto: Path, plano: Plano, destino: Path) -> None:
    from docx import Document
    from docx.enum.style import WD_STYLE_TYPE
    from docx.enum.text import WD_ALIGN_PARAGRAPH as AL
    from docx.enum.text import WD_LINE_SPACING
    from docx.oxml import OxmlElement
    from docx.oxml.ns import qn
    from docx.shared import Pt

    doc = Document(str(bruto))
    body = doc.element.body

    def tw(mm: float) -> str:
        return str(round(mm * 1440 / 25.4))

    def el(nome: str, **attrs: str) -> object:
        e = OxmlElement(nome)
        for k, v in attrs.items():
            e.set(qn(f"w:{k}"), str(v))
        return e

    def eh(e: object, nome: str) -> bool:
        return e.tag == qn(nome)

    def estilo_de(e: object) -> str:
        pr = e.find(qn("w:pPr" if eh(e, "w:p") else "w:tblPr"))
        st = pr.find(qn("w:pStyle" if eh(e, "w:p") else "w:tblStyle")) if pr is not None else None
        return st.get(qn("w:val")) if st is not None else ""

    def texto_de(e: object) -> str:
        return "".join(t.text or "" for t in e.iter() if t.tag in (qn("w:t"), M_NS + "t"))

    def filhos() -> list:
        return [e for e in body if not eh(e, "w:sectPr")]

    # ---- estilos
    estilos = doc.styles.element
    for rf in estilos.iter(qn("w:rFonts")):
        mono = any("Consolas" in v or "Courier" in v for v in rf.attrib.values())
        for a in list(rf.attrib):
            del rf.attrib[a]
        for a in ("ascii", "hAnsi", "cs", "eastAsia"):
            rf.set(qn(f"w:{a}"), MONO if mono else SERIFA)
    for cor in list(estilos.iter(qn("w:color"))):
        cor.getparent().remove(cor)
    padrao = estilos.find(qn("w:docDefaults")).find(qn("w:rPrDefault")).find(qn("w:rPr"))
    padrao.find(qn("w:lang")).set(qn("w:val"), "pt-BR")
    for nome in ("w:sz", "w:szCs"):
        padrao.find(qn(nome)).set(qn("w:val"), "20")

    por_nome = {s.name: s for s in doc.styles}

    def estilo(nome: str, *, pt: float | None = None, negrito: bool | None = None, italico: bool | None = None,
               versalete: bool | None = None, alinhar: object = None, antes: float | None = None,
               depois: float | None = None, entrelinha: float | None = None, primeira: float | None = None,
               esquerda: float | None = None, junto: bool | None = None, exata: bool = False) -> None:
        if nome not in por_nome:
            por_nome[nome] = doc.styles.add_style(nome, WD_STYLE_TYPE.PARAGRAPH)
            por_nome[nome].base_style = por_nome["Normal"]
        st = por_nome[nome]
        if pt is not None:
            st.font.size = Pt(pt)
        if negrito is not None:
            st.font.bold = negrito
        if italico is not None:
            st.font.italic = italico
        if versalete is not None:
            st.font.small_caps = versalete
        pf = st.paragraph_format
        if alinhar is not None:
            pf.alignment = alinhar
        if antes is not None:
            pf.space_before = Pt(antes)
        if depois is not None:
            pf.space_after = Pt(depois)
        if entrelinha is not None:
            pf.line_spacing = Pt(entrelinha)
            pf.line_spacing_rule = WD_LINE_SPACING.EXACTLY if exata else WD_LINE_SPACING.AT_LEAST
        if primeira is not None:
            pf.first_line_indent = Pt(primeira)
        if esquerda is not None:
            pf.left_indent = Pt(esquerda)
        if junto is not None:
            pf.keep_with_next = junto

    estilo("Normal", pt=10, antes=0, depois=0)
    estilo("Body Text", alinhar=AL.JUSTIFY, antes=0, depois=0, entrelinha=12, primeira=10)
    estilo("Compact", pt=8, alinhar=AL.LEFT, antes=0, depois=0, entrelinha=9, exata=True, primeira=0)
    estilo("Heading 1", pt=10, negrito=False, italico=False, versalete=True, alinhar=AL.CENTER, antes=7, depois=3, entrelinha=12)
    estilo("Heading 2", pt=10, negrito=False, italico=True, alinhar=AL.LEFT, antes=6, depois=3, entrelinha=12)
    estilo("Caption", pt=8, italico=False, alinhar=AL.JUSTIFY, antes=4, depois=0, entrelinha=9, exata=True)
    estilo("Table Caption", alinhar=AL.CENTER, antes=0, depois=3, junto=True)
    estilo("Figure", alinhar=AL.CENTER, antes=0, depois=0, junto=True)
    estilo("Source Code", pt=8, alinhar=AL.LEFT, antes=0, depois=0, entrelinha=9, exata=True)
    estilo("Title", pt=24, negrito=False, alinhar=AL.CENTER, antes=0, depois=12)
    estilo("Abstract", pt=9, negrito=True, alinhar=AL.JUSTIFY, antes=0, depois=5, entrelinha=10, exata=True, primeira=9)
    estilo("Bibliography", pt=8, alinhar=AL.JUSTIFY, antes=0, depois=0, entrelinha=9, exata=True, esquerda=17, primeira=-17)
    estilo("Nota de tabela", pt=7, alinhar=AL.LEFT, antes=2, depois=0, entrelinha=8, exata=True)
    estilo("Autor IEEE", pt=10, alinhar=AL.CENTER, antes=0, depois=0, entrelinha=12)
    por_nome["Verbatim Char"].font.size = None
    # O modelo do pandoc prende o resumo ao parágrafo seguinte; aqui ele quebra de coluna como texto comum.
    por_nome["Abstract"].paragraph_format.keep_with_next = False
    por_nome["Abstract"].paragraph_format.keep_together = False
    # A ordem das propriedades dentro de um parágrafo e de um trecho é fixa no formato do Word.
    ORDEM = {
        "pPr": ["pStyle", "keepNext", "keepLines", "pageBreakBefore", "framePr", "widowControl", "numPr",
                "suppressLineNumbers", "pBdr", "shd", "tabs", "suppressAutoHyphens", "kinsoku", "wordWrap",
                "overflowPunct", "topLinePunct", "autoSpaceDE", "autoSpaceDN", "bidi", "adjustRightInd",
                "snapToGrid", "spacing", "ind", "contextualSpacing", "mirrorIndents", "suppressOverlap", "jc",
                "textDirection", "textAlignment", "textboxTightWrap", "outlineLvl", "divId", "cnfStyle", "rPr",
                "sectPr", "pPrChange"],
        "rPr": ["rStyle", "rFonts", "b", "bCs", "i", "iCs", "caps", "smallCaps", "strike", "dstrike", "outline",
                "shadow", "emboss", "imprint", "noProof", "snapToGrid", "vanish", "webHidden", "color", "spacing",
                "w", "kern", "position", "sz", "szCs", "highlight", "u", "effect", "bdr", "shd", "fitText",
                "vertAlign", "rtl", "cs", "em", "lang", "eastAsianLayout", "specVanish", "oMath"],
    }

    def por(pai: object, novo: object) -> None:
        """Põe a propriedade na posição que o formato exige, no lugar da que já houver com o mesmo nome."""
        ordem = ORDEM[pai.tag.split("}")[1]]
        posicao = ordem.index(novo.tag.split("}")[1])
        for velho in pai.findall(novo.tag):
            pai.remove(velho)
        for filho in pai:
            nome_filho = filho.tag.split("}")[1]
            if nome_filho in ordem and ordem.index(nome_filho) > posicao:
                filho.addprevious(novo)
                return
        pai.append(novo)

    # Título, autores, títulos de seção e células de tabela não se hifenizam, como no PDF.
    for nome in ("Title", "Autor IEEE", "Heading 1", "Heading 2", "Compact"):
        por(por_nome[nome].element.get_or_add_pPr(), el("w:suppressAutoHyphens"))
    ID_NOTA = por_nome["Nota de tabela"].style_id

    def por_estilo(p: object, nome: str) -> None:
        pPr = p.get_or_add_pPr()
        st = pPr.find(qn("w:pStyle"))
        if st is None:
            st = el("w:pStyle")
            pPr.insert(0, st)
        st.set(qn("w:val"), por_nome[nome].style_id)

    def idioma(p: object, valor: str) -> None:
        for r in p.iter(qn("w:r")):
            por(r.get_or_add_rPr(), el("w:lang", val=valor))

    def partir(t: object, marca: str, separador: str) -> None:
        """Troca a marca dentro de um w:t por uma quebra de linha ou uma tabulação."""
        antes, depois = t.text.split(marca, 1)
        t.text = antes
        resto = OxmlElement("w:t")
        resto.text = depois
        resto.set(XML_SPACE, "preserve")
        t.addnext(resto)
        t.addnext(el(separador))

    # ---- parágrafos marcados: título, resumos, notas de tabela, referências
    rotulos = {"RESUMO": "Resumo", "PALAVRAS": "Palavras-chave", "ABSTRACT": "Abstract", "KEYWORDS": "Keywords"}
    titulo_el = None
    for p in [e for e in filhos() if eh(e, "w:p")]:
        t = next(p.iter(qn("w:t")), None)
        m = re.match(rf"{MARCA}([A-Z]+){MARCA}", t.text or "") if t is not None else None
        if m:
            nome = m.group(1)
            t.text = t.text[m.end():]
            t.set(XML_SPACE, "preserve")
            if nome == "TITULO":
                por_estilo(p, "Title")
                titulo_el = p
            elif nome in rotulos:
                por_estilo(p, "Abstract")
                r = OxmlElement("w:r")
                r.get_or_add_rPr().append(el("w:i"))
                rt = OxmlElement("w:t")
                rt.text = rotulos[nome]
                r.append(rt)
                travessao = OxmlElement("w:r")
                tt = OxmlElement("w:t")
                tt.text = "—"
                travessao.append(tt)
                primeiro = p.find(qn("w:r"))
                primeiro.addprevious(r)
                primeiro.addprevious(travessao)
                if nome in ("ABSTRACT", "KEYWORDS"):
                    idioma(p, "en-US")
            elif nome == "NOTA":
                por_estilo(p, "Nota de tabela")
            elif nome == "REF":
                por_estilo(p, "Bibliography")
                partir(t, f"{MARCA}TAB{MARCA}", "w:tab")
                idioma(p, "en-US")
                # Endereço não é palavra: sem isto, a hifenização põe um hífen falso no meio dele.
                for link in p.iter(qn("w:hyperlink")):
                    for r in link.iter(qn("w:r")):
                        por(r.get_or_add_rPr(), el("w:noProof"))
        elif estilo_de(p) == "TableCaption":
            # "Tabela I" numa linha e o título embaixo, em versalete, como no modelo.
            t = next(x for x in p.iter(qn("w:t")) if MARCA in (x.text or ""))
            partir(t, MARCA, "w:br")
            rotulo, titulo = t.getparent(), OxmlElement("w:r")
            titulo.append(rotulo[-1])
            rotulo.addnext(titulo)
            e = titulo
            while e is not None:
                if eh(e, "w:r"):
                    por(e.get_or_add_rPr(), el("w:smallCaps"))
                e = e.getnext()
    if MARCA in texto_de(body):
        raise RuntimeError("sobrou marca de preparação no texto do Word")

    # ---- quais elementos pertencem a cada figura e a cada tabela
    lista = filhos()
    tabelas, figuras = [], []
    i = 0
    while i < len(lista):
        e = lista[i]
        if eh(e, "w:p") and estilo_de(e) == "TableCaption":
            grupo_ = [e, lista[i + 1]]
            if i + 2 < len(lista) and estilo_de(lista[i + 2]) == ID_NOTA:
                grupo_.append(lista[i + 2])
            tabelas.append(grupo_)
        elif estilo_de(e) in ("CaptionedFigure", "FigureTable"):
            grupo_ = [e, lista[i + 1]]
            figuras.append(grupo_)
        else:
            i += 1
            continue
        i += len(grupo_)
    if len(tabelas) != len(plano.tabelas) or len(figuras) != len(plano.figuras):
        raise RuntimeError(f"o Word tem {len(tabelas)} tabelas e {len(figuras)} figuras; o LaTeX, "
                           f"{len(plano.tabelas)} e {len(plano.figuras)}")

    # ---- tabelas
    def bordas(tc: object, **lados: int) -> None:
        tcPr = tc.find(qn("w:tcPr"))
        b = tcPr.find(qn("w:tcBorders"))
        if b is None:
            b = OxmlElement("w:tcBorders")
            span = tcPr.find(qn("w:gridSpan"))
            (span if span is not None else tcPr.find(qn("w:tcW"))).addnext(b)
        for lado in ("top", "bottom"):
            if lado in lados:
                velho = b.find(qn(f"w:{lado}"))
                if velho is not None:
                    b.remove(velho)
                novo = el(f"w:{lado}", val="single", sz=lados[lado], space="0", color="000000")
                b.insert(0, novo) if lado == "top" else b.append(novo)

    def refazer_tblPr(tbl: object, largura_mm: float, *, margem: int = 45, no_topo: str = "") -> None:
        """Propriedades da tabela, na ordem que o Word exige.

        no_topo: "margin" faz a tabela flutuar no topo da página, sobre as duas colunas; "text", no topo da coluna.
        """
        velho = tbl.find(qn("w:tblPr"))
        novo = OxmlElement("w:tblPr")
        if no_topo:
            novo.append(el("w:tblpPr", leftFromText="0", rightFromText="0", topFromText="0", bottomFromText="200",
                           vertAnchor="margin", horzAnchor=no_topo, tblpXSpec="center", tblpYSpec="top"))
            novo.append(el("w:tblOverlap", val="never"))
        novo.append(el("w:tblW", w=tw(largura_mm), type="dxa"))
        novo.append(el("w:jc", val="center"))
        novo.append(el("w:tblLayout", type="fixed"))
        mar = OxmlElement("w:tblCellMar")
        mar.append(el("w:left", w=str(margem), type="dxa"))
        mar.append(el("w:right", w=str(margem), type="dxa"))
        novo.append(mar)
        # Sem isto, o estilo de tabela padrão do arquivo põe um fio sob a primeira linha.
        novo.append(el("w:tblLook", val="0000", firstRow="0", lastRow="0", firstColumn="0", lastColumn="0",
                       noHBand="1", noVBand="1"))
        if velho is None:
            tbl.insert(0, novo)
        else:
            tbl.replace(velho, novo)

    def larguras_de(tbl: object, info: Tabela) -> list[float]:
        base = LARGURA if info.larga else COLUNA
        n = len(info.colunas)
        maior = [3] * n
        for tr in tbl.findall(qn("w:tr")):
            tcs = tr.findall(qn("w:tc"))
            if len(tcs) == n:
                maior = [max(a, len(texto_de(tc))) for a, tc in zip(maior, tcs)]
        natural = [c * 1.40 + 2.6 for c in maior]  # milímetros, em corpo 8
        fixas = [f * base if f else None for _, f in info.colunas]
        livre = base - sum(x for x in fixas if x)
        soma = sum(nat for nat, fx in zip(natural, fixas) if fx is None)
        if not soma:
            return [x or 0.0 for x in fixas]
        escala = livre / soma if any(fixas) else min(1.0, base / soma)
        return [fx if fx else nat * escala for nat, fx in zip(natural, fixas)]

    for (legenda, tbl, *_), info in zip(tabelas, plano.tabelas):
        larguras = larguras_de(tbl, info)
        refazer_tblPr(tbl, sum(larguras))
        grade = tbl.find(qn("w:tblGrid"))
        for col, mm in zip(grade.findall(qn("w:gridCol")), larguras):
            col.set(qn("w:w"), tw(mm))
        linhas = tbl.findall(qn("w:tr"))
        for n_linha, tr in enumerate(linhas):
            coluna = 0
            for tc in tr.findall(qn("w:tc")):
                tcPr = tc.find(qn("w:tcPr"))
                span = tcPr.find(qn("w:gridSpan"))
                n_span = int(span.get(qn("w:val"))) if span is not None else 1
                for velho in tcPr.findall(qn("w:tcW")):
                    tcPr.remove(velho)
                tcPr.insert(0, el("w:tcW", w=tw(sum(larguras[coluna:coluna + n_span])), type="dxa"))
                coluna += n_span
                if n_linha == 0:
                    bordas(tc, top=8)
                if n_linha == len(linhas) - 1:
                    bordas(tc, bottom=8)
                if n_linha == info.linhas_de_cabecalho - 1:
                    bordas(tc, bottom=4)
                elif n_linha < info.linhas_de_cabecalho and n_span > 1:
                    bordas(tc, bottom=4)
                if n_linha in info.regras:
                    bordas(tc, top=4)

    # ---- figuras: tamanho das imagens e, nas que vêm em tabela, a largura da moldura
    fracoes = [f for fig in plano.figuras for f in fig.imagens]
    imagens = list(body.iter(qn("wp:inline")))
    if len(imagens) != len(fracoes):
        raise RuntimeError(f"o Word tem {len(imagens)} imagens; o LaTeX, {len(fracoes)}")
    for inline, fracao in zip(imagens, fracoes):
        ext = inline.find(qn("wp:extent"))
        cx, cy = int(ext.get("cx")), int(ext.get("cy"))
        novo_cx = round(fracao * LARGURA * EMU_POR_MM)
        novo_cy = round(cy * novo_cx / cx)
        for alvo in [ext, *(a for a in inline.iter(qn("a:ext")) if a.get("cx"))]:
            alvo.set("cx", str(novo_cx))
            alvo.set("cy", str(novo_cy))
    for (moldura, _), info in zip(figuras, plano.figuras):
        if not eh(moldura, "w:tbl"):
            continue
        largura = LARGURA if info.larga else COLUNA
        refazer_tblPr(moldura, largura, margem=0)
        moldura.find(qn("w:tblGrid")).find(qn("w:gridCol")).set(qn("w:w"), tw(largura))
        tc = moldura.find(qn("w:tr")).find(qn("w:tc"))
        tc.find(qn("w:tcPr")).insert(0, el("w:tcW", w=tw(largura), type="dxa"))
        for p in tc.findall(qn("w:p")):
            if estilo_de(p) == "SourceCode":
                p.find(qn("w:pPr")).remove(p.find(qn("w:pPr")).find(qn("w:jc")))
            else:
                por(p.find(qn("w:pPr")), el("w:ind", firstLine="0"))

    # ---- título de subseção logo abaixo do de seção: sem o espaço de cima, como no PDF
    lista = filhos()
    for anterior, p in zip(lista, lista[1:]):
        if estilo_de(p) == "Heading2" and estilo_de(anterior) == "Heading1":
            por(p.get_or_add_pPr(), el("w:spacing", before="0"))

    # ---- equações: sem recuo, com respiro; o parágrafo seguinte continua a frase, sem recuo
    for i, p in enumerate(lista):
        if eh(p, "w:p") and p.find(M_NS + "oMathPara") is not None:
            por(p.get_or_add_pPr(), el("w:spacing", before="100", after="100"))
            por(p.get_or_add_pPr(), el("w:ind", firstLine="0"))
            por(lista[i + 1].get_or_add_pPr(), el("w:ind", firstLine="0"))

    # ---- lista numerada no formato do modelo: "1)" com o texto alinhado depois do número
    for lvl in doc.part.numbering_part.element.iter(qn("w:lvl")):
        if lvl.get(qn("w:ilvl")) == "0" and lvl.find(qn("w:numFmt")).get(qn("w:val")) == "decimal":
            lvl.find(qn("w:lvlText")).set(qn("w:val"), "%1)")
            ind = lvl.find(qn("w:pPr")).find(qn("w:ind"))
            ind.set(qn("w:left"), "484")
            ind.set(qn("w:hanging"), "284")

    # ---- bloco de autores, lado a lado, logo abaixo do título
    autores = doc.add_table(rows=1, cols=len(plano.autores))
    titulo_el.addnext(autores._tbl)
    refazer_tblPr(autores._tbl, LARGURA, margem=0)
    for col in autores._tbl.find(qn("w:tblGrid")).findall(qn("w:gridCol")):
        col.set(qn("w:w"), tw(LARGURA / len(plano.autores)))
    for celula, (nome, linhas_autor) in zip(autores.rows[0].cells, plano.autores):
        tcPr = celula._tc.get_or_add_tcPr()
        for velho in tcPr.findall(qn("w:tcW")):
            tcPr.remove(velho)
        tcPr.insert(0, el("w:tcW", w=tw(LARGURA / len(plano.autores)), type="dxa"))
        primeiro = celula.paragraphs[0]
        primeiro.style = por_nome["Autor IEEE"]
        primeiro.add_run(nome).font.size = Pt(11)
        for linha in linhas_autor:
            celula.add_paragraph(linha, style=por_nome["Autor IEEE"])

    def paragrafo_vazio(altura_pt: float) -> object:
        p = OxmlElement("w:p")
        pPr = p.get_or_add_pPr()
        pPr.append(el("w:spacing", before="0", after="0", line=str(round(altura_pt * 20)), lineRule="exact"))
        rPr = OxmlElement("w:rPr")
        rPr.append(el("w:sz", val="2"))
        pPr.append(rPr)
        return p

    # ---- figuras e tabelas flutuam como no LaTeX: cada uma numa moldura presa ao topo, as largas sobre
    # as duas colunas e as estreitas na coluna. A moldura fica ancorada no parágrafo que vem logo depois dela.
    def moldura_no_topo(grupo_: list, larga: bool) -> object:
        largura = LARGURA if larga else COLUNA
        tbl = OxmlElement("w:tbl")
        refazer_tblPr(tbl, largura, margem=0, no_topo="margin" if larga else "text")
        grade = OxmlElement("w:tblGrid")
        grade.append(el("w:gridCol", w=tw(largura)))
        tbl.append(grade)
        tr = OxmlElement("w:tr")
        trPr = OxmlElement("w:trPr")
        trPr.append(el("w:cantSplit"))
        tr.append(trPr)
        tc = OxmlElement("w:tc")
        tcPr = OxmlElement("w:tcPr")
        tcPr.append(el("w:tcW", w=tw(largura), type="dxa"))
        tc.append(tcPr)
        tr.append(tc)
        tbl.append(tr)
        grupo_[0].addprevious(tbl)
        for e in grupo_:
            tc.append(e)
        if not eh(grupo_[-1], "w:p"):
            tc.append(paragrafo_vazio(1))
        return tbl

    rotulos_molduras = [f"Tabela {romano(n)}" for n in range(1, len(tabelas) + 1)] + \
                       [f"Figura {n}" for n in range(1, len(figuras) + 1)]
    molduras = [moldura_no_topo(g, info.larga) for grupos, infos in ((tabelas, plano.tabelas), (figuras, plano.figuras))
                for g, info in zip(grupos, infos)]
    # Adiamento: a moldura desce N parágrafos de texto. Da última para a primeira, para manter a ordem
    # entre molduras que param no mesmo ponto.
    desconhecidas = set(ADIAR) - set(rotulos_molduras)
    if desconhecidas:
        raise RuntimeError(f"ADIAR cita o que não existe: {sorted(desconhecidas)}")
    for m in sorted(molduras, key=filhos().index, reverse=True):
        n, alvo, e = ADIAR.get(rotulos_molduras[molduras.index(m)], 0), None, m.getnext()
        while e is not None and n > 0:
            if eh(e, "w:p") and texto_de(e).strip():
                n, alvo = n - 1, e
            e = e.getnext()
        if alvo is not None:
            alvo.addnext(m)
    ordem = filhos()
    for grupo_de_molduras in (molduras[:len(tabelas)], molduras[len(tabelas):]):
        posicoes = [ordem.index(m) for m in grupo_de_molduras]
        if posicoes != sorted(posicoes):
            raise RuntimeError("ADIAR tirou figuras ou tabelas da ordem numérica")
    # O LaTeX não põe figura no alto da primeira página: a que nasce na introdução vai para o início da Seção II.
    segunda_secao = [e for e in filhos() if estilo_de(e) == "Heading1"][1]
    for m in molduras:
        ordem = filhos()
        if ordem.index(m) < ordem.index(segunda_secao):
            segunda_secao.addprevious(m)
    # Duas molduras seguidas viram uma só tabela no Word: um parágrafo mínimo entre elas mantém as duas.
    for m in molduras:
        if eh(m.getnext(), "w:tbl"):
            m.addnext(paragrafo_vazio(1))

    # ---- seções: título e autores em uma coluna; o resto em duas
    def secao(colunas: int) -> object:
        s = OxmlElement("w:sectPr")
        s.append(el("w:type", val="continuous"))
        s.append(el("w:pgSz", w=tw(PAGINA[0]), h=tw(PAGINA[1])))
        s.append(el("w:pgMar", top=tw(MARGEM["top"]), right=tw(MARGEM["right"]), bottom=tw(MARGEM["bottom"]),
                    left=tw(MARGEM["left"]), header="720", footer="720", gutter="0"))
        s.append(el("w:cols", num=str(colunas), space=tw(VAO)) if colunas == 2 else el("w:cols", space="720"))
        return s

    # A quebra de seção vai num parágrafo vazio próprio: num parágrafo de texto, o Word estica a última linha.
    depois_dos_autores = paragrafo_vazio(12)
    autores._tbl.addnext(depois_dos_autores)
    por(depois_dos_autores.get_or_add_pPr(), secao(1))
    # A quebra depois da última referência equilibra as duas colunas da última página.
    fim_do_texto = paragrafo_vazio(1)
    filhos()[-1].addnext(fim_do_texto)
    por(fim_do_texto.get_or_add_pPr(), secao(2))
    fim_do_texto.addnext(paragrafo_vazio(1))
    final = body.find(qn("w:sectPr"))
    for filho in list(final):
        final.remove(filho)
    for filho in list(secao(2)):
        final.append(filho)

    # ---- hifenização automática, como no PDF, e dados do arquivo
    doc.settings.element.find(qn("w:defaultTabStop")).addnext(el("w:autoHyphenation"))
    # Sem a versão declarada, o Word abre o arquivo em "modo de compatibilidade", com a diagramação antiga.
    compat = OxmlElement("w:compat")
    compat.append(el("w:compatSetting", name="compatibilityMode", uri="http://schemas.microsoft.com/office/word", val="15"))
    doc.settings.element.find(qn("w:rsids")).addprevious(compat)
    doc.core_properties.title = plano.titulo
    doc.core_properties.author = plano.autores[0][0]
    doc.core_properties.language = "pt-BR"
    doc.save(str(destino))


def conferir(arquivo: Path) -> None:
    """Pede ao Word o PDF do arquivo e diz quantas páginas saíram e onde sobrou coluna em branco."""
    import fitz

    with tempfile.TemporaryDirectory(prefix="artigo-word-") as nome:
        pdf = Path(nome).resolve() / "conferencia.pdf"
        comando = (
            "$w = New-Object -ComObject Word.Application; $w.Visible = $false; $w.DisplayAlerts = 0; "
            f"try {{ $d = $w.Documents.Open('{arquivo.resolve()}', $false, $true); "
            f"$d.ExportAsFixedFormat('{pdf}', 17); $d.Close($false) }} "
            "finally { if ($w.Documents.Count -eq 0) { $w.Quit() } }")
        subprocess.run(["powershell", "-NoProfile", "-Command", comando], check=True)
        doc = fitz.open(pdf)
        print(f"{doc.page_count} páginas no Word")
        limite = (PAGINA[1] - MARGEM["bottom"]) * 72 / 25.4
        for n, pagina in enumerate(list(doc)[:-1], 1):
            meio = pagina.rect.width / 2
            caixas = [b[:4] for b in pagina.get_text("blocks") if b[4].strip()]
            caixas += [i["bbox"] for i in pagina.get_image_info()]
            for lado, da_coluna in (("esquerda", lambda c: c[0] < meio - 10), ("direita", lambda c: c[2] > meio + 10)):
                sobra = (limite - max((c[3] for c in caixas if da_coluna(c)), default=0.0)) * 25.4 / 72
                if sobra > 25:
                    print(f"  página {n}, coluna da {lado}: {sobra:.0f} mm em branco (veja ADIAR)")
        doc.close()


def main() -> None:
    args = [a for a in sys.argv[1:] if a != "--conferir"]
    destino = Path(args[0]) if args else RAIZ / "artigo.docx"
    with tempfile.TemporaryDirectory(prefix="artigo-word-") as nome:
        tmp = Path(nome).resolve()
        compilar_latex(tmp)
        tex = (RAIZ / "artigo.tex").read_text(encoding="utf-8")
        pre, plano = preparar(tex, (tmp / "artigo.aux").read_text(encoding="utf-8"), (tmp / "artigo.bbl").read_text(encoding="utf-8"))
        (tmp / "pre.tex").write_text(pre, encoding="utf-8", newline="\n")
        exportar_diagrama(tmp)
        rodar_pandoc(tmp)
        formatar(tmp / "bruto.docx", plano, destino)
    print(destino)
    if "--conferir" in sys.argv:
        conferir(destino)


if __name__ == "__main__":
    main()

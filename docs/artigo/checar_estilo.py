"""Conferência mecânica de estilo de um .tex em português.

Adapta ao português a "mechanical gate" da skill paper-writing (SNL-UCSB):
cada regra M# abaixo corresponde à regra de mesmo número no arquivo
author_profile/gate_mechanical.md da skill. A conferência aponta trechos
para você ler e decidir. Ela não reescreve nada e erra para mais de
propósito: cada ocorrência é corrigida ou justificada por quem escreve.

Uso, a partir de docs/artigo:
    python checar_estilo.py meu-artigo.tex
    python checar_estilo.py --autoteste
"""
import re
import sys

# Sinônimos que o mapa de termos de project_context.md manda evitar.
# Edite a lista para o seu artigo.
TERMOS_A_EVITAR = [
    "dashboard", "stub", "mock", "wrapper", "worker", "back-end", "front-end",
    "resolução", "plantio simulado", "dados simulados", "painel Talhão", "o sistema Talhão",
    "modelo de contagem", "modelo de volume", "o modelo do colega",
]

PARTICIPIO = (
    r"(?:\w+(?:ad|id|íd)[oa]s?|(?:re|des|pre)?(?:feit|dit|escrit|vist|post|abert|cobert|descobert|obtid|ganh|gast|pag|"
    r"entregu|aceit|impress|expost|compost|propost|dispost|inclus|extint)[oa]s?)"
)
AUXILIAR = r"(?:é|são|foi|foram|era|eram|será|serão|seja|sejam|fosse|fossem|sendo|sido|ser|fica|ficam|ficou|ficaram)"

# (regra, o que procurar, expressão)
REGRAS = [
    ("M1", "travessão ou hífen duplo no lugar de vírgula, dois-pontos ou ponto", r"---|—|–| -- "),
    ("M2", "negação usada como efeito (afirme o que a coisa é)",
     r",? e não |, não |não (?:apenas|só|somente)\b.{0,60}\b(?:mas|como) também|em vez de|ao invés de|"
     r"mais do que (?:apenas|só)|\bnão\b[^.]{0,60}, mas |por um lado|por outro lado"),
    ("M3/M4", "frase de efeito e intensificador vazio",
     r"\bna verdade\b|\bde fato\b|\bem essência\b|\bno fundo\b|\bverdadeiramente\b|\brealmente\b|"
     r"\bsimplesmente\b|\bessencialmente\b|\bfundamentalmente\b|\bjustamente\b|"
     r"(?:é importante|vale|cabe) (?:notar|destacar|ressaltar|lembrar|salientar)|"
     r"o ponto (?:central|chave) é|a ideia central é|menos esperado|mais importante"),
    ("M5/M16", "adjetivo que elogia sem medir (troque por número ou apague)",
     r"\binovador\w*|\bsignificativ\w*|\bsubstancia(?:l|is)\b|\bimpressionante\w*|\bpromissor\w*|"
     r"\babrangente\w*|\brobust\w*|\bpoderos\w*|\bestado da arte\b|\bde ponta\b(?! a\b)|\bcrucia(?:l|is)\b|"
     r"\bparadigma\w*|\balavanc\w*|\butiliz\w*|\bimpact(?:a|am|ou|ar|ando)\b|\batualmente\b|"
     r"\brelevante\w*|\beficiente\w*|\bmodern[oa]s?\b"),
    ("M6", "abertura de frase que adia a afirmação",
     r"(?:^|[.;:] )(?:Além disso|Ademais|Adicionalmente|Outrossim|Notavelmente|Vale (?:ressaltar|destacar)|"
     r"Cabe (?:ressaltar|destacar)|É importante|De fato|Em última análise|Por sua vez|Dito isso|"
     r"Nesse sentido|Dessa forma|Desse modo|Assim sendo|Portanto|Diante disso)\b"),
    ("M10", "promessa sem mecanismo (diga como)",
     r"\bpromete\w*|tem o potencial de|abre (?:as )?portas?|abre caminho|está prestes a|\bviabiliza\w*|"
     r"\bpotencializa\w*"),
    ("M11", "voz passiva com ser + particípio (diga quem faz)", rf"\b{AUXILIAR}\s+(?:\w+mente\s+)?{PARTICIPIO}\b"),
    ("M11b", "voz passiva com -se (confira: verbo reflexivo pode ficar)",
     r"\b\w+(?:ou|aram|eu|eram|iu|iram|a|am|e|em)-se\b"),
    ("M12", "palavras a mais",
     r"o fato de que|\ba fim de\b|com o (?:objetivo|intuito) de|no sentido de|\bde modo a\b|"
     r"devido ao fato de|\bem termos de\b|no que (?:diz respeito|tange)|\bum dos mais\b|faz com que|"
     r"tem como objetivo|através d[eoa]s?\b"),
    ("M13", "qualificador fraco (use a palavra forte)",
     r"\b(?:muito|muita|bastante|um tanto|razoavelmente|certamente|claramente|extremamente|altamente)\b"),
    ("M15", "exclamação, ou pergunta fora da introdução", r"(?<!\[)!|\?"),
    ("M18", "abertura que anuncia em vez de afirmar",
     r"Neste (?:artigo|trabalho)|Nesta seção|Est[ea] (?:artigo|trabalho|seção) (?:apresenta|propõe|descreve|aborda)"),
    ("HES", "hesitação (afirme, ou diga o limite com número)",
     r"\bpode(?:m)? (?:ser|vir a|ajudar)\b|\btalvez\b|\bpossivelmente\b|\bacredita-se\b|\bacreditamos\b|"
     r"\bparece(?:m)?\b"),
    ("TERMO", "sinônimo fora do mapa de termos", "|".join(re.escape(t) for t in TERMOS_A_EVITAR)),
]


def sem_marcacao(texto):
    """Apaga o conteúdo de \\pendente{...} e \\preencher{...}, que é recado ao autor, mantendo as linhas."""
    saida, i = [], 0
    while i < len(texto):
        m = re.compile(r"\\(?:pendente|preencher)\{").match(texto, i)
        if not m:
            saida.append(texto[i])
            i += 1
            continue
        nivel, j = 1, m.end()
        while j < len(texto) and nivel:
            nivel += {"{": 1, "}": -1}.get(texto[j], 0)
            j += 1
        saida.append("\n" * texto.count("\n", i, j))
        i = j
    return "".join(saida)


def corpo(texto):
    """Linhas (número, texto) do corpo: sem comentários, sem cabeçalho, sem abstract em inglês."""
    linhas, dentro, ingles = [], False, False
    texto = sem_marcacao("\n".join(re.sub(r"(?<!\\)%.*", "", linha) for linha in texto.splitlines()))
    for n, linha in enumerate(texto.splitlines(), 1):
        if r"\maketitle" in linha or (r"\begin{document}" in linha and r"\maketitle" not in texto):
            dentro = True
            continue
        if r"\bibliographystyle" in linha:
            dentro = False
        if r"\begin{otherlanguage}" in linha:
            ingles = True
        if dentro and not ingles and linha.strip():
            linhas.append((n, linha))
        if r"\end{otherlanguage}" in linha:
            ingles = False
    return linhas


def ocorrencias(linhas):
    """{regra: [(linha, trecho)]} para cada regra com ocorrência."""
    achados = {}
    for regra, _, expressao in REGRAS:
        # M6 e M18 só valem em começo de frase, por isso diferenciam maiúscula
        padrao = re.compile(expressao, 0 if regra in ("M6", "M18") else re.IGNORECASE)
        for n, linha in linhas:
            for m in padrao.finditer(linha):
                inicio, fim = max(m.start() - 25, 0), min(m.end() + 25, len(linha))
                achados.setdefault(regra, []).append((n, linha[inicio:fim].strip()))
    return achados


def frases(linhas):
    """Frases do texto corrido, sem tabelas, figuras, listas de marcação e comandos."""
    texto, pular = [], 0
    for _, linha in linhas:
        if re.search(r"\\begin\{(table|figure|tabular|IEEEkeywords)", linha):
            pular += 1
        if not pular and not re.match(r"\s*\\(section|subsection|label|title|author|maketitle|IEEE)", linha):
            texto.append(linha.strip())
        if re.search(r"\\end\{(table|figure|tabular|IEEEkeywords)", linha):
            pular = max(pular - 1, 0)
    t = " ".join(texto)
    t = re.sub(r"\\(?:cite|ref|label|begin|end)\{[^{}]*\}", "", t)
    t = re.sub(r"\$[^$]*\$", "N", t)
    for _ in range(3):  # comandos aninhados: fica o conteúdo
        t = re.sub(r"\\[a-zA-Z]+\*?(?:\[[^\]]*\])?\{([^{}]*)\}", r"\1", t)
    t = re.sub(r"\\[a-zA-Z]+\*?|[{}~]", " ", t)
    t = re.sub(r"\bet al\.", "et al", t)
    partes = re.split(r"(?<=[.!?:])\s+(?=[A-ZÀ-Ú(`])", t)
    return [p.strip() for p in partes if len(p.split()) >= 3]


def relatorio(caminho):
    with open(caminho, encoding="utf-8") as arquivo:
        linhas = corpo(arquivo.read())
    achados = ocorrencias(linhas)
    for regra, descricao, _ in REGRAS:
        itens = achados.get(regra, [])
        print(f"\n{regra}  {descricao}: {len(itens)}")
        for n, trecho in itens:
            print(f"   L{n}: ...{trecho}...")
    fr = frases(linhas)
    tamanhos = [len(f.split()) for f in fr]
    longas = [f for f in fr if len(f.split()) > 40]
    print(f"\nFRASES  {len(fr)} frases, média de {sum(tamanhos) / max(len(fr), 1):.1f} palavras (alvo: perto de 21)")
    print(f"FRASES  acima de 40 palavras: {len(longas)}")
    for f in longas:
        print(f"   ({len(f.split())}) {f[:110]}...")
    print("\nRESUMO  " + "  ".join(f"{r}={len(achados.get(r, []))}" for r, _, _ in REGRAS))


def autoteste():
    exemplo = corpo(
        "\\begin{document}\n"
        "O painel foi construído em ciclos --- e não de uma vez.\n"
        "Além disso, o resultado é muito significativo.\n"
        "% comentário com --- que não conta\n"
        "O servidor baixa a imagem. Mediu-se a latência.\n"
        "\\bibliographystyle{IEEEtran}\n"
    )
    a = ocorrencias(exemplo)
    assert len(a["M1"]) == 1, a.get("M1")
    assert len(a["M11"]) == 1 and len(a["M11b"]) == 1, (a.get("M11"), a.get("M11b"))
    assert "M2" in a and "M6" in a and "M13" in a and "M5/M16" in a
    assert len(frases(exemplo)) == 4, frases(exemplo)
    print("autoteste: ok")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    autoteste() if sys.argv[1] == "--autoteste" else relatorio(sys.argv[1])

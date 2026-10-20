#!/usr/bin/env python3
"""Calcula a pontuação SUS e as métricas por tarefa a partir de sus-respostas.csv.

Uso:
    python calcular_sus.py sus-respostas.csv
    python calcular_sus.py --selftest

Colunas esperadas (cabeçalho do CSV):
    participante, perfil, exemplo, q1..q10, t1_ok, t1_seg, ..., t6_ok, t6_seg

Linhas ignoradas: coluna `exemplo` = 1 OU participante começando com "EXEMPLO".
Respostas q1..q10 devem ser inteiros de 1 a 5. Linha inválida é avisada e pulada.
t*_ok aceita S/N (ou 1/0); t*_seg é o tempo em segundos (pode ficar vazio).

Pontuação (Brooke, 1996): ímpares contribuem resposta-1, pares 5-resposta, soma x 2,5.
Faixa (Bangor, Kortum e Miller, 2008): <50 não aceitável, 50-70 marginal, >70 aceitável.
Sem dependências externas. Python 3.8+.
"""

from __future__ import annotations

import csv
import statistics
import sys
from pathlib import Path

N_TAREFAS = 6
COLUNAS_SUS = [f"q{i}" for i in range(1, 11)]


def pontuacao_sus(respostas: list[int]) -> float:
    """Dez respostas de 1 a 5 -> pontuação de 0 a 100."""
    if len(respostas) != 10 or any(r < 1 or r > 5 for r in respostas):
        raise ValueError(f"respostas inválidas: {respostas}")
    soma = 0
    for indice, resposta in enumerate(respostas, start=1):
        soma += resposta - 1 if indice % 2 == 1 else 5 - resposta
    return soma * 2.5


def faixa_bangor(pontuacao: float) -> str:
    if pontuacao < 50:
        return "não aceitável"
    if pontuacao <= 70:
        return "marginal"
    return "aceitável"


def adjetivo_bangor(pontuacao: float) -> str:
    """Adjetivo cuja média observada (Bangor et al., 2009) é a mais próxima."""
    tabela = [
        (12.5, "pior imaginável"),
        (20.3, "péssimo"),
        (35.7, "ruim"),
        (50.9, "OK"),
        (71.4, "bom"),
        (85.5, "excelente"),
        (90.9, "melhor imaginável"),
    ]
    return min(tabela, key=lambda item: abs(item[0] - pontuacao))[1]


def eh_exemplo(linha: dict[str, str]) -> bool:
    nome = (linha.get("participante") or "").strip().upper()
    marca = (linha.get("exemplo") or "").strip()
    return marca == "1" or nome.startswith("EXEMPLO")


def ler_participantes(caminho: Path) -> list[dict]:
    """Lê o CSV e devolve só as linhas válidas, já com a pontuação calculada."""
    validos: list[dict] = []
    with caminho.open(encoding="utf-8-sig", newline="") as arquivo:
        leitor = csv.DictReader(arquivo)
        faltando = [c for c in ["participante", *COLUNAS_SUS] if c not in (leitor.fieldnames or [])]
        if faltando:
            sys.exit(f"Aviso: cabeçalho sem as colunas {faltando}. Nada calculado.")
        for numero, linha in enumerate(leitor, start=2):
            if eh_exemplo(linha):
                continue
            try:
                respostas = [int(linha[c].strip()) for c in COLUNAS_SUS]
                pontuacao = pontuacao_sus(respostas)
            except (ValueError, AttributeError):
                print(f"Aviso: linha {numero} ({linha.get('participante')!r}) com resposta SUS inválida. Pulada.")
                continue
            validos.append({"linha": linha, "sus": pontuacao})
    return validos


def tarefa_ok(valor: str | None) -> bool | None:
    v = (valor or "").strip().upper()
    if v in {"S", "SIM", "1", "Y"}:
        return True
    if v in {"N", "NAO", "NÃO", "0"}:
        return False
    return None


def segundos(valor: str | None) -> float | None:
    v = (valor or "").strip().replace(",", ".")
    try:
        return float(v)
    except ValueError:
        return None


def fmt(numero: float | None, casas: int = 1) -> str:
    if numero is None:
        return "-"
    return f"{numero:.{casas}f}".replace(".", ",")


def tabela_participantes(participantes: list[dict]) -> str:
    linhas = ["| Participante | Perfil | SUS | Faixa (Bangor et al., 2008) |", "|---|---|---|---|"]
    for p in participantes:
        linha = p["linha"]
        linhas.append(
            f"| {linha['participante']} | {linha.get('perfil', '')} | {fmt(p['sus'])} | {faixa_bangor(p['sus'])} |"
        )
    return "\n".join(linhas)


def tabela_resumo(participantes: list[dict]) -> str:
    notas = [p["sus"] for p in participantes]
    media = statistics.mean(notas)
    desvio = statistics.stdev(notas) if len(notas) > 1 else None
    linhas = [
        "| Métrica | Valor |",
        "|---|---|",
        f"| Participantes válidos | {len(notas)} |",
        f"| Média SUS | {fmt(media)} |",
        f"| Desvio padrão (amostral) | {fmt(desvio)} |",
        f"| Mediana | {fmt(statistics.median(notas))} |",
        f"| Mínimo / máximo | {fmt(min(notas))} / {fmt(max(notas))} |",
        f"| Posição em relação à média de referência 68 (Sauro, 2011) | {'acima' if media > 68 else 'abaixo' if media < 68 else 'igual'} |",
        f"| Faixa de aceitabilidade da média (Bangor et al., 2008) | {faixa_bangor(media)} |",
        f"| Adjetivo mais próximo (Bangor et al., 2009) | {adjetivo_bangor(media)} |",
    ]
    return "\n".join(linhas)


def tabela_tarefas(participantes: list[dict]) -> str:
    linhas = [
        "| Tarefa | Concluíram | Taxa de conclusão | Tempo médio (s) | Tempo mediano (s) | n com tempo |",
        "|---|---|---|---|---|---|",
    ]
    for t in range(1, N_TAREFAS + 1):
        oks = [tarefa_ok(p["linha"].get(f"t{t}_ok")) for p in participantes]
        oks = [o for o in oks if o is not None]
        tempos = [segundos(p["linha"].get(f"t{t}_seg")) for p in participantes]
        tempos = [s for s in tempos if s is not None]
        concluiram = sum(oks)
        taxa = f"{100 * concluiram / len(oks):.0f}%" if oks else "-"
        media = statistics.mean(tempos) if tempos else None
        mediana = statistics.median(tempos) if tempos else None
        linhas.append(
            f"| T{t} | {concluiram}/{len(oks)} | {taxa} | {fmt(media, 0)} | {fmt(mediana, 0)} | {len(tempos)} |"
        )
    return "\n".join(linhas)


def relatorio(caminho: Path) -> str:
    participantes = ler_participantes(caminho)
    if not participantes:
        return (
            "Aviso: nenhum participante válido no CSV (só linhas de exemplo ou linhas inválidas). "
            "Nada calculado."
        )
    return "\n\n".join(
        [
            "### Pontuação SUS por participante",
            tabela_participantes(participantes),
            "### Resumo",
            tabela_resumo(participantes),
            "### Desempenho por tarefa",
            tabela_tarefas(participantes),
        ]
    )


def selftest() -> None:
    assert pontuacao_sus([5, 1, 5, 1, 5, 1, 5, 1, 5, 1]) == 100.0
    assert pontuacao_sus([1, 5, 1, 5, 1, 5, 1, 5, 1, 5]) == 0.0
    assert pontuacao_sus([3] * 10) == 50.0
    assert pontuacao_sus([4, 2, 4, 1, 4, 2, 5, 2, 4, 2]) == 80.0  # exemplo do questionário
    assert faixa_bangor(49.9) == "não aceitável"
    assert faixa_bangor(70) == "marginal"
    assert faixa_bangor(70.1) == "aceitável"
    assert adjetivo_bangor(72) == "bom"
    assert adjetivo_bangor(80) == "excelente"  # 80 está a 5,5 de 85,5 e a 8,6 de 71,4
    assert eh_exemplo({"participante": "exemplo-P01", "exemplo": ""})
    assert eh_exemplo({"participante": "P01", "exemplo": "1"})
    assert not eh_exemplo({"participante": "P01", "exemplo": "0"})
    print("selftest ok")


def main(argv: list[str]) -> None:
    if len(argv) == 2 and argv[1] == "--selftest":
        selftest()
        return
    if len(argv) != 2:
        sys.exit("Uso: python calcular_sus.py sus-respostas.csv  |  python calcular_sus.py --selftest")
    caminho = Path(argv[1])
    if not caminho.is_file():
        sys.exit(f"Aviso: arquivo não encontrado: {caminho}")
    print(relatorio(caminho))


if __name__ == "__main__":
    for fluxo in (sys.stdout, sys.stderr):
        try:
            fluxo.reconfigure(encoding="utf-8")  # console do Windows
        except AttributeError:
            pass
    main(sys.argv)

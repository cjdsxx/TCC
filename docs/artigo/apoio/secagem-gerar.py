"""Gera as imagens mensais de quatro reservatórios sintéticos com volume conhecido.

Cada reservatório é um tanque de 100 x 100 m na borda, 4 m de profundidade máxima e talude 3
(3 m na horizontal por 1 na vertical): o mesmo tronco de pirâmide do algoritmo de volume. A
imagem tem 0,3 m por pixel e cobre o retângulo da área; a lâmina é um quadrado de água no
centro, do tamanho que o volume do mês dá. O consumo diário é constante; dois reservatórios só
secam, e dois recebem recarga de chuva em outubro e novembro.

Roda dentro da imagem do adaptador de volume, a partir da raiz do repositório (Git Bash):

    MSYS_NO_PATHCONV=1 docker compose run --rm --no-deps \
        -v "$(pwd -W)/docs/artigo/apoio:/exp" adapter-pool python /exp/secagem-gerar.py

Grava em secagem-imagens/ (fora do Git; refaz igual) um PNG por mês e reservatório, e
secagem-verdade.json com o volume verdadeiro de cada mês, o consumo e a data em que esvazia.
"""
import json
import math
import pathlib
from datetime import date, timedelta

import cv2
import numpy as np

PASTA = pathlib.Path("/exp")
SAIDA = PASTA / "secagem-imagens"
BORDA_M, PROFUNDIDADE_M, TALUDE = 100.0, 4.0, 3.0
ESCALA_M = 0.3
LADO_PX = round(BORDA_M / ESCALA_M)  # a imagem é o retângulo da área
FUNDO_M = BORDA_M - 2 * TALUDE * PROFUNDIDADE_M  # 76 m
SOLO_BGR = (60, 110, 150)
AGUA_BGR = (60, 120, 40)  # o verde-escuro do teste do adaptador
DIAS = [date(2026, m, 15) for m in range(4, 12)]  # abril a novembro de 2026

# nome, volume em 15/abr (m³), consumo (m³/dia), recarga de chuva por mês (m³)
CENARIOS = (
    ("Seca A", 26_000, 100, {}),
    ("Seca B", 30_000, 80, {}),
    ("Recarga A", 22_000, 90, {10: 9_000, 11: 6_000}),
    ("Recarga B", 27_000, 70, {10: 7_000}),
)


def volume(lado_lamina_m: float) -> float:
    """Tronco de pirâmide de base quadrada: lâmina em cima, fundo de FUNDO_M embaixo."""
    d = (lado_lamina_m - FUNDO_M) / (2 * TALUDE)
    return d / 3 * (lado_lamina_m**2 + FUNDO_M**2 + lado_lamina_m * FUNDO_M)


def lado_da_lamina(v: float) -> float:
    """Inverso de volume(), por bisseção: o lado da lâmina que guarda `v` m³."""
    baixo, alto = FUNDO_M, BORDA_M
    for _ in range(60):
        meio = (baixo + alto) / 2
        baixo, alto = (meio, alto) if volume(meio) < v else (baixo, meio)
    return (baixo + alto) / 2


SAIDA.mkdir(exist_ok=True)
verdade = []
for nome, v0, consumo, recarga in CENARIOS:
    v = float(v0)
    for i, dia in enumerate(DIAS):
        if i:
            v = max(0.0, v - consumo * (dia - DIAS[i - 1]).days + recarga.get(dia.month, 0))
        lado_px = round(lado_da_lamina(v) / ESCALA_M)
        img = np.full((LADO_PX, LADO_PX, 3), SOLO_BGR, np.uint8)
        a = (LADO_PX - lado_px) // 2
        img[a : a + lado_px, a : a + lado_px] = AGUA_BGR
        arquivo = f"{nome.lower().replace(' ', '-')}-{dia:%Y-%m}.png"
        cv2.imwrite(str(SAIDA / arquivo), img)
        verdade.append({
            "reservatorio": nome, "dia": dia.isoformat(), "arquivo": arquivo, "volume": round(v, 1),
            "consumo": consumo, "esvaziaEm": (dia + timedelta(days=v / consumo)).isoformat(),
            "capacidade": round(volume(BORDA_M), 1),
        })
        print(f"{nome} {dia}: {v:,.0f} m³, lâmina de {lado_px} px; esvazia em {dia + timedelta(days=v / consumo)}")

(PASTA / "secagem-verdade.json").write_text(json.dumps(
    {"bordaM": BORDA_M, "profundidadeM": PROFUNDIDADE_M, "talude": TALUDE, "escalaM": ESCALA_M, "ladoPx": LADO_PX, "meses": verdade},
    ensure_ascii=False), encoding="utf-8")

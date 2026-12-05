"""Simula doze reservatórios dia a dia e gera a imagem de cada mês (E3 do pré-registro do sétimo ciclo).

O mundo simulado tem o que o cálculo da plataforma não conhece: consumo que muda com a estação e de um
dia para o outro, evaporação pela lâmina e chuva depois de cada leitura. O tanque é o tronco de pirâmide
que o algoritmo de volume supõe: 100 x 100 m na borda, 4 m de profundidade, talude 3 (3 m na
horizontal por 1 na vertical), capacidade de 31.168 m³.

Por dia, de 1/4/2026 a 31/12/2027:
  consumo   = c0 x fator do mês (1,2 de mai. a set.; 1,0 em abr. e out.; 0,6 de nov. a mar.)
              x ruído lognormal de média 1 e sigma 0,15; c0 sorteado entre 70 e 110 m³/dia;
  evaporação = área da lâmina x 4 mm (mai. a out.) ou 3 mm (nov. a abr.);
  chuva     = dia chuvoso com probabilidade 0,35 (out. a mar.), 0,12 (abr. e set.) ou 0,02 (mai. a
              ago.), altura exponencial de média 12 mm; entrada = altura x (lâmina + 30.000 m²);
  volume entre 0 e a capacidade (o excesso verte). Volume em 1/4/2026 entre 60 e 95% da capacidade.

A imagem de cada dia 15, de abril a novembro de 2026, tem 0,3 m por pixel e cobre o retângulo do
tanque (333 px, que a plataforma lê como 100 m); a lâmina é desenhada nesse tamanho de pixel.
A verdade de cada leitura é o primeiro dia seguinte em que o volume simulado chega a zero.

Roda dentro da imagem do adaptador de volume, a partir da raiz do repositório (Git Bash):

    MSYS_NO_PATHCONV=1 docker compose run --rm --no-deps \
        -v "$(pwd -W)/docs/artigo/apoio:/exp" adapter-pool python /exp/secagem2-gerar.py

Grava secagem2-imagens/ (fora do Git; refaz igual com as mesmas sementes) e secagem2-verdade.json.
"""
import json
import math
import pathlib
from datetime import date, timedelta

import cv2
import numpy as np

PASTA = pathlib.Path("/exp")
SAIDA = PASTA / "secagem2-imagens"
BORDA_M, PROFUNDIDADE_M, TALUDE = 100.0, 4.0, 3.0
FUNDO_M = BORDA_M - 2 * TALUDE * PROFUNDIDADE_M  # 76 m
LADO_PX = round(BORDA_M / 0.3)  # 333 px: a plataforma lê 100 m / 333 px = 0,3003 m por pixel
SOLO_BGR = (60, 110, 150)
AGUA_BGR = (60, 120, 40)
BACIA_M2 = 30_000.0
INICIO, FIM = date(2026, 4, 1), date(2027, 12, 31)
LEITURAS = [date(2026, m, 15) for m in range(4, 12)]
SEMENTES = range(101, 113)


def volume(lado_m: float) -> float:
    """Tronco de pirâmide de base quadrada: lâmina de lado `lado_m` em cima, fundo de FUNDO_M embaixo."""
    d = (lado_m - FUNDO_M) / (2 * TALUDE)
    return d / 3 * (lado_m**2 + FUNDO_M**2 + lado_m * FUNDO_M)


def lado_da_lamina(v: float) -> float:
    """Inverso de volume(), por bisseção."""
    baixo, alto = FUNDO_M, BORDA_M
    for _ in range(60):
        meio = (baixo + alto) / 2
        baixo, alto = (meio, alto) if volume(meio) < v else (baixo, meio)
    return (baixo + alto) / 2


CAPACIDADE = volume(BORDA_M)


def fator_consumo(mes: int) -> float:
    return 1.2 if 5 <= mes <= 9 else 1.0 if mes in (4, 10) else 0.6


def evaporacao_m(mes: int) -> float:
    return 0.004 if 5 <= mes <= 10 else 0.003


def chance_de_chuva(mes: int) -> float:
    return 0.35 if mes >= 10 or mes <= 3 else 0.12 if mes in (4, 9) else 0.02


SAIDA.mkdir(exist_ok=True)
reservatorios = []
for semente in SEMENTES:
    rng = np.random.default_rng(semente)
    c0 = float(rng.uniform(70, 110))
    v = float(rng.uniform(0.60, 0.95)) * CAPACIDADE
    v0 = v
    diario = []
    dia = INICIO
    while dia <= FIM:
        lamina_m2 = lado_da_lamina(v) ** 2 if v > 0 else FUNDO_M**2
        consumo = c0 * fator_consumo(dia.month) * math.exp(rng.normal(0, 0.15) - 0.15**2 / 2)
        evaporacao = evaporacao_m(dia.month) * lamina_m2 if v > 0 else 0.0
        chuva_mm = float(rng.exponential(12.0)) if rng.random() < chance_de_chuva(dia.month) else 0.0
        entrada = chuva_mm / 1000 * (lamina_m2 + BACIA_M2)
        v = min(CAPACIDADE, max(0.0, v - consumo - evaporacao + entrada))
        diario.append({
            "dia": dia.isoformat(), "volume": round(v, 1), "consumo": round(consumo, 1),
            "evaporacao": round(evaporacao, 1), "chuvaMm": round(chuva_mm, 1), "entrada": round(entrada, 1),
        })
        dia += timedelta(days=1)

    nome = f"R{semente}"
    por_dia = {d["dia"]: d for d in diario}
    leituras = []
    for dia_leitura in LEITURAS:
        vol = por_dia[dia_leitura.isoformat()]["volume"]
        vazio = next((d["dia"] for d in diario if d["dia"] > dia_leitura.isoformat() and d["volume"] <= 0), None)
        lado_px = round(lado_da_lamina(vol) * LADO_PX / BORDA_M) if vol > 0 else 0
        img = np.full((LADO_PX, LADO_PX, 3), SOLO_BGR, np.uint8)
        a = (LADO_PX - lado_px) // 2
        if lado_px:
            img[a : a + lado_px, a : a + lado_px] = AGUA_BGR
        arquivo = f"{nome.lower()}-{dia_leitura:%Y-%m}.png"
        cv2.imwrite(str(SAIDA / arquivo), img)
        leituras.append({
            "dia": dia_leitura.isoformat(), "volume": vol, "arquivo": arquivo, "esvaziaEm": vazio,
            "diasAteEsvaziar": (date.fromisoformat(vazio) - dia_leitura).days if vazio else None,
            "volumeDesenhado": round(volume(lado_px * BORDA_M / LADO_PX), 1) if lado_px else 0.0,
        })
        print(f"{nome} {dia_leitura}: {vol:,.0f} m³; lâmina de {lado_px} px; esvazia em {vazio or 'não esvazia até 2027-12-31'}")
    reservatorios.append({"nome": nome, "semente": semente, "c0": round(c0, 1), "v0": round(v0, 1), "leituras": leituras, "diario": diario})

(PASTA / "secagem2-verdade.json").write_text(json.dumps({
    "bordaM": BORDA_M, "profundidadeM": PROFUNDIDADE_M, "talude": TALUDE, "capacidade": round(CAPACIDADE, 1),
    "ladoPx": LADO_PX, "baciaM2": BACIA_M2, "reservatorios": reservatorios,
}, ensure_ascii=False), encoding="utf-8")

"""Gera as imagens mensais de cinco talhões sintéticos com desfalques conhecidos.

O gerador é o do algoritmo de contagem (contagem_eucalipto.sintetico), o mesmo do teste do
adaptador: plantio 3 x 2 m, 5% de falhas de plantio, 120 x 120 m, pixel de 0,3 m. Cada talhão
tem oito meses, de abril a novembro de 2026. Em junho, agosto e outubro some uma clareira com
2%, 5% e 10% das árvores vivas; nos outros meses nada muda além do ruído da imagem e do sensor.

Roda dentro da imagem do adaptador, a partir da raiz do repositório (Git Bash):

    MSYS_NO_PATHCONV=1 docker compose run --rm --no-deps \
        -v "$(pwd -W)/docs/artigo/apoio:/exp" adapter-eucalyptus python /exp/desfalque-gerar.py

Grava em desfalque-imagens/ (fora do Git; refaz igual com as mesmas sementes) um PNG por mês
e talhão, recortado no retângulo do talhão, e desfalque-verdade.json com a verdade de cada mês.
"""
import json
import pathlib

import imageio.v3 as iio
import numpy as np
from contagem_eucalipto import sintetico

PASTA = pathlib.Path("/exp")
SAIDA = PASTA / "desfalque-imagens"
LADO_M = 120.0
ESCALA_M = 0.3
SEMENTES = (7, 11, 13, 17, 19)
MESES = ("2026-04", "2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11")
PERDA_NO_MES = {"2026-06": 0.02, "2026-08": 0.05, "2026-10": 0.10}  # fração das árvores vivas


def clareira(lugares: np.ndarray, viva: np.ndarray, fracao: float, rng: np.random.Generator) -> np.ndarray:
    """Índices das árvores vivas mais próximas de um centro sorteado: um desfalque contíguo."""
    vivas = np.flatnonzero(viva)
    k = round(fracao * len(vivas))
    centro = lugares[rng.choice(vivas)]
    distancia = np.hypot(*(lugares[vivas] - centro).T)
    return vivas[np.argsort(distancia)[:k]]


def recorte(rgb: np.ndarray) -> np.ndarray:
    """Tira a faixa de solo em volta: fica o retângulo do talhão, como o usuário o enviaria."""
    m = round(sintetico.MARGEM_COR_M / ESCALA_M)
    lado = round(LADO_M / ESCALA_M)
    return rgb[m : m + lado, m : m + lado]


SAIDA.mkdir(exist_ok=True)
verdade = []
for semente in SEMENTES:
    rng = np.random.default_rng(semente)
    p = sintetico.ParametrosTalhao(f"S{semente}", 0, 0, 3.0, 2.0, 0.05, 1.0, 30.0, 1.0, 1.0)
    lugares, viva = sintetico.posicoes_plantio(p, LADO_M, LADO_M, rng)
    covas = len(viva)
    removidas_px: list[list[float]] = []
    for mes in MESES:
        perda = PERDA_NO_MES.get(mes, 0.0)
        if perda:
            idx = clareira(lugares, viva, perda, rng)
            viva = viva.copy()
            viva[idx] = False
            m = sintetico.MARGEM_COR_M / ESCALA_M
            removidas_px += (sintetico.para_pixels(lugares[idx], LADO_M, ESCALA_M) - m).round(1).tolist()
        rgb = recorte(sintetico.imagem_em_cor(lugares, viva, p, LADO_M, ESCALA_M, rng))
        nome = f"s{semente}-{mes}.png"
        iio.imwrite(SAIDA / nome, np.clip(rgb, 0, 255).astype(np.uint8))
        verdade.append({
            "semente": semente, "mes": mes, "arquivo": nome, "covas": covas, "vivas": int(viva.sum()),
            "perdaNoMes": perda, "removidasAteAgoraPx": list(removidas_px),
        })
        print(f"semente {semente}, {mes}: {int(viva.sum())} vivas de {covas} covas; perda no mês {perda:.0%}; {rgb.shape[1]} x {rgb.shape[0]} px")

(PASTA / "desfalque-verdade.json").write_text(json.dumps(verdade, ensure_ascii=False), encoding="utf-8")

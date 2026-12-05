"""Gera as imagens mensais dos dez talhões sintéticos do sétimo ciclo (E2 do pré-registro).

O gerador é o do algoritmo de contagem (contagem_eucalipto.sintetico), o mesmo do sexto ciclo:
plantio 3 x 2 m, 5% de falhas de plantio, 120 x 120 m, pixel de 0,3 m, oito meses de abril a
novembro de 2026. A diferença é o formato da perda, sorteada em todo o talhão:
  - espalhada (sementes 23, 29, 31, 37, 41): morrem 2%, 5% e 10% das árvores vivas em junho, agosto
    e outubro;
  - gradual (sementes 43, 47, 53, 59, 61): morre 1,5% das árvores vivas por mês, de maio a novembro.

Roda dentro da imagem do adaptador, a partir da raiz do repositório (Git Bash):

    MSYS_NO_PATHCONV=1 docker compose run --rm --no-deps \
        -v "$(pwd -W)/docs/artigo/apoio:/exp" adapter-eucalyptus python /exp/desfalque2-gerar.py

Grava em desfalque2-imagens/ (fora do Git; refaz igual com as mesmas sementes) um PNG por mês
e talhão, e desfalque2-verdade.json com a verdade de cada mês.
"""
import json
import pathlib

import imageio.v3 as iio
import numpy as np
from contagem_eucalipto import sintetico

PASTA = pathlib.Path("/exp")
SAIDA = PASTA / "desfalque2-imagens"
LADO_M = 120.0
ESCALA_M = 0.3
MESES = ("2026-04", "2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11")
CENARIOS = {
    "espalhada": ((23, 29, 31, 37, 41), {"2026-06": 0.02, "2026-08": 0.05, "2026-10": 0.10}),
    "gradual": ((43, 47, 53, 59, 61), {m: 0.015 for m in MESES[1:]}),
}


def recorte(rgb: np.ndarray) -> np.ndarray:
    """Tira a faixa de solo em volta: fica o retângulo do talhão, como o usuário o enviaria."""
    m = round(sintetico.MARGEM_COR_M / ESCALA_M)
    lado = round(LADO_M / ESCALA_M)
    return rgb[m : m + lado, m : m + lado]


SAIDA.mkdir(exist_ok=True)
verdade = []
for cenario, (sementes, perdas) in CENARIOS.items():
    for semente in sementes:
        rng = np.random.default_rng(semente)
        p = sintetico.ParametrosTalhao(f"S{semente}", 0, 0, 3.0, 2.0, 0.05, 1.0, 30.0, 1.0, 1.0)
        lugares, viva = sintetico.posicoes_plantio(p, LADO_M, LADO_M, rng)
        covas = len(viva)
        for mes in MESES:
            perda = perdas.get(mes, 0.0)
            if perda:
                vivas = np.flatnonzero(viva)
                mortas = rng.choice(vivas, size=round(perda * len(vivas)), replace=False)
                viva = viva.copy()
                viva[mortas] = False
            rgb = recorte(sintetico.imagem_em_cor(lugares, viva, p, LADO_M, ESCALA_M, rng))
            nome = f"{cenario}-s{semente}-{mes}.png"
            iio.imwrite(SAIDA / nome, np.clip(rgb, 0, 255).astype(np.uint8))
            verdade.append({
                "cenario": cenario, "semente": semente, "mes": mes, "arquivo": nome,
                "covas": covas, "vivas": int(viva.sum()), "perdaNoMes": perda,
            })
            print(f"{cenario} s{semente} {mes}: {int(viva.sum())} vivas de {covas} covas; perda no mês {perda:.1%}")

(PASTA / "desfalque2-verdade.json").write_text(json.dumps(verdade, ensure_ascii=False), encoding="utf-8")

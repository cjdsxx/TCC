"""Imagens dos talhões do nono ciclo, fora do plano de análise do sétimo: E6 e E7.

E6 (variação entre imagens): os mesmos dez talhões de E2 (mesmas sementes, mesmas árvores e mesmas perdas,
pela mesma ordem de sorteios de desfalque2-gerar.py), com cada imagem mensal alterada de forma independente,
como imagens reais de datas diferentes. Duas condições, com sorteios separados dos do talhão:
  - radiometrica: contraste x U(0,85; 1,15), brilho + U(-15; 15) níveis, gradiente de iluminação linear de
    até +-10% numa direção sorteada e desfoque gaussiano de sigma U(0; 1) pixel, com 0,3 m por pixel;
  - completa: a radiométrica, mais o recorte deslocado de 1 a 3 pixels em x e em y (erro de
    georreferência) e o pixel reamostrado para U(0,3; 0,5) m pela média da área (sensor mais grosso).
E7 (sementes novas): dez talhões com sementes que nenhum experimento anterior usou, no desenho de E2
(perdas espalhadas de 2, 5 e 10% em junho, agosto e outubro; perda gradual de 1,5% ao mês), sem alteração
de imagem. Servem para avaliar em dados novos as regras que mudaram depois de ver E2 e E5.

Roda dentro da imagem do adaptador, a partir da raiz do repositório (Git Bash):

    MSYS_NO_PATHCONV=1 docker compose run --rm --no-deps \
        -v "$(pwd -W)/docs/artigo/apoio:/exp" adapter-eucalyptus python /exp/nono-talhoes-gerar.py

Grava nono-talhoes-imagens/ (fora do Git; refaz igual com as mesmas sementes) e nono-talhoes-verdade.json.
"""
import json
import pathlib

import imageio.v3 as iio
import numpy as np
from contagem_eucalipto import sintetico
from PIL import Image
from scipy.ndimage import gaussian_filter

PASTA = pathlib.Path("/exp")
SAIDA = PASTA / "nono-talhoes-imagens"
LADO_M = 120.0
ESCALA_M = 0.3
MESES = ("2026-04", "2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11")
PERDA_ESPALHADA = {"2026-06": 0.02, "2026-08": 0.05, "2026-10": 0.10}
PERDA_GRADUAL = {m: 0.015 for m in MESES[1:]}
E2 = {"espalhada": (23, 29, 31, 37, 41), "gradual": (43, 47, 53, 59, 61)}
E7 = {"espalhada": (67, 71, 73, 79, 83), "gradual": (89, 97, 101, 103, 107)}
CONDICOES = ("radiometrica", "completa")


def recorte(rgb: np.ndarray, dx: int = 0, dy: int = 0) -> np.ndarray:
    """O retângulo do talhão, como em desfalque2-gerar.py; dx e dy deslocam a janela em pixels."""
    m = round(sintetico.MARGEM_COR_M / ESCALA_M)
    lado = round(LADO_M / ESCALA_M)
    return rgb[m + dy : m + dy + lado, m + dx : m + dx + lado]


def radiometria(rgb: np.ndarray, rng: np.random.Generator) -> tuple[np.ndarray, dict]:
    contraste = float(rng.uniform(0.85, 1.15))
    brilho = float(rng.uniform(-15, 15))
    angulo = float(rng.uniform(0, 2 * np.pi))
    gradiente = float(rng.uniform(-0.10, 0.10))
    desfoque = float(rng.uniform(0.0, 1.0))
    h, w = rgb.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    # -1 a 1 ao longo da direção sorteada: um lado mais claro e o outro mais escuro
    eixo = ((xx - w / 2) * np.cos(angulo) + (yy - h / 2) * np.sin(angulo)) / (max(h, w) / 2)
    luz = 1 + gradiente * np.clip(eixo, -1, 1)
    out = (rgb.astype(float) - 128) * contraste + 128 + brilho
    out = out * luz[..., None]
    out = np.stack([gaussian_filter(out[..., c], desfoque) for c in range(3)], axis=-1)
    return np.clip(out, 0, 255), {"contraste": contraste, "brilho": brilho, "gradiente": gradiente, "desfoquePx": desfoque}


def reamostrar(rgb: np.ndarray, pixel_m: float) -> np.ndarray:
    lado = round(LADO_M / pixel_m)
    img = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8))
    return np.asarray(img.resize((lado, lado), Image.Resampling.BOX))


def talhao(cenario: str, semente: int, perdas: dict):
    """Os oito meses do talhão, na mesma ordem de sorteios de desfalque2-gerar.py: (mês, imagem com margem, verdade)."""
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
        rgb = sintetico.imagem_em_cor(lugares, viva, p, LADO_M, ESCALA_M, rng)
        yield mes, rgb, {"cenario": cenario, "semente": semente, "mes": mes, "covas": covas, "vivas": int(viva.sum()), "perdaNoMes": perda}


SAIDA.mkdir(exist_ok=True)
verdade = []
for experimento, sementes in (("E6", E2), ("E7", E7)):
    for cenario, lista in sementes.items():
        perdas = PERDA_ESPALHADA if cenario == "espalhada" else PERDA_GRADUAL
        for semente in lista:
            for mes, rgb, v in talhao(cenario, semente, perdas):
                if experimento == "E6":
                    # A base de E6 é, pixel a pixel, a imagem que E2 enviou
                    e2 = iio.imread(PASTA / "desfalque2-imagens" / f"{cenario}-s{semente}-{mes}.png")
                    assert np.array_equal(e2, np.clip(recorte(rgb), 0, 255).astype(np.uint8)), f"base diferente de E2: {cenario} s{semente} {mes}"
                condicoes = CONDICOES if experimento == "E6" else ("sem alteração",)
                for k, condicao in enumerate(condicoes):
                    # Sorteio da alteração separado do talhão: a mesma imagem de base nas duas condições
                    rng_img = np.random.default_rng([semente, MESES.index(mes), k, 9])
                    params: dict = {"pixelM": ESCALA_M}
                    if condicao == "sem alteração":
                        img = recorte(rgb)
                    else:
                        dx = dy = 0
                        if condicao == "completa":
                            dx = int(rng_img.choice([-1, 1]) * rng_img.integers(1, 4))
                            dy = int(rng_img.choice([-1, 1]) * rng_img.integers(1, 4))
                        img, params = radiometria(recorte(rgb, dx, dy), rng_img)
                        params["deslocamentoPx"] = [dx, dy]
                        params["pixelM"] = ESCALA_M
                        if condicao == "completa":
                            params["pixelM"] = float(rng_img.uniform(0.3, 0.5))
                            img = reamostrar(img, params["pixelM"])
                    sufixo = "" if condicao == "sem alteração" else f"-{condicao}"
                    nome = f"{experimento.lower()}{sufixo}-{cenario}-s{semente}-{mes}.png"
                    iio.imwrite(SAIDA / nome, np.clip(img, 0, 255).astype(np.uint8))
                    verdade.append({**v, "experimento": experimento, "condicao": condicao, "arquivo": nome, "lado": int(img.shape[0]), **params})
                    print(f"{experimento} {condicao} {cenario} s{semente} {mes}: {v['vivas']} vivas; {img.shape[1]} px; {params}")

(PASTA / "nono-talhoes-verdade.json").write_text(json.dumps(verdade, ensure_ascii=False), encoding="utf-8")

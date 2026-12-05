"""Auto-verificação: python test_adapter.py (dentro da imagem ou com o pacote instalado)."""

import asyncio
import io
import json

import imageio.v3 as iio
import numpy as np
from contagem_eucalipto import sintetico
from fastapi import UploadFile

import main

LADO_M = 120.0


def analyze(params: dict, imagem: bytes) -> dict:
    up = UploadFile(filename="x.png", file=io.BytesIO(imagem))
    return asyncio.run(main.analyze(image=up, params=json.dumps(params)))


def recusa(params: dict, imagem: bytes) -> str:
    """O motivo pelo qual a contagem direta não rodou; falha se o número não for a referência."""
    r = analyze({"areaHa": 10, "expectedTreesPerHa": 1500, **params}, imagem)
    assert r["source"].startswith("densidade de plantio"), r["source"]
    assert r["summary"]["basis"] == "reference", r["summary"]
    assert (r["summary"]["value"], r["summary"]["error"]) == (15000, 3750), r["summary"]
    return r["warnings"][0]


def captura(fino: np.ndarray, escala: float, rng: np.random.Generator) -> tuple[bytes, dict]:
    """O plantio simulado como o painel o enviaria: PNG mais os parâmetros da captura."""
    rgb = sintetico.ver_com_sensor(fino, escala, rng)
    altura, largura = rgb.shape[:2]
    m = sintetico.MARGEM_COR_M / escala
    # bbox fictício em que 1 grau = 1 pixel, com o norte em cima
    params = {
        "metersPerPixel": escala,
        "width": largura,
        "height": altura,
        "bbox": {"west": 0, "east": largura, "north": 0, "south": -altura},
        "polygon": [[m, -m], [largura - m, -m], [largura - m, -(altura - m)], [m, -(altura - m)], [m, -m]],
    }
    return iio.imwrite("<bytes>", np.clip(rgb, 0, 255).astype(np.uint8), extension=".png"), params


# Plantio simulado dele (3 × 2 m, 5% de falha): o número de árvores é conhecido
rng = np.random.default_rng(7)
p = sintetico.ParametrosTalhao("S001", 0, 0, 3.0, 2.0, 0.05, 1.0, 30.0, 1.0, 1.0)
lugares, viva = sintetico.posicoes_plantio(p, LADO_M, LADO_M, rng)
fino = sintetico.cor_fina(lugares, viva, p, LADO_M, rng)
reais = int(viva.sum())

# A 0,3 m/px a contagem direta acerta e devolve falhas e desenho
png, params = captura(fino, 0.3, rng)
r = analyze({"areaHa": LADO_M**2 / 10_000, **params}, png)
contadas = r["summary"]["value"]
assert r["source"].startswith("contagem direta"), r["source"]
assert abs(contadas - reais) / reais < 0.10, (contadas, reais)
assert r["overlay_png_base64"], "faltou o desenho"
assert r["detections"] and all(d["label"] == "falha" for d in r["detections"]), r["detections"][:3]
print(f"0,3 m/px: {contadas} contadas, {reais} reais, {len(r['detections'])} falhas; {r['source']}")

# O mesmo plantio a 1,5 m/px: as copas somem, e sai a referência com o motivo, não o número do modelo
grosso, params_grosso = captura(fino, 1.5, rng)
motivo = recusa(params_grosso, grosso)
assert "não tem resolução" in motivo, motivo
print(f"1,5 m/px: caiu na referência. {motivo}")

# Sem contorno nem escala, e com arquivo que não é imagem
assert "contorno" in recusa({}, png)
assert "não é uma imagem" in recusa(params, b"lixo")

# Sem área não há resposta
try:
    analyze({}, png)
    raise AssertionError("deveria recusar sem areaHa")
except Exception as e:  # noqa: BLE001
    assert getattr(e, "status_code", None) == 422, e

print("ok: adaptador do Marcelo")

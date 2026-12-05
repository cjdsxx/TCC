"""Auto-verificação: python test_adapter.py (dentro da imagem do adaptador)."""

import asyncio
import io
import json

import cv2
import numpy as np
from fastapi import HTTPException, UploadFile

import main

ESCALA = 0.1  # m por pixel
LADO_PX = 400  # imagem de 40 x 40 m
BORDA = (20, 380)  # contorno de 361 x 361 px depois de rasterizado: 36,1 m de lado na borda
LAMINA = (50, 350)  # lâmina de 30 x 30 m: 900 m²
SOLO_BGR = (60, 110, 150)
AGUA_BGR = (60, 120, 40)  # verde-escuro, dentro do perfil "Verde / algal" dele


def png(com_agua: bool = True) -> bytes:
    bgr = np.full((LADO_PX, LADO_PX, 3), SOLO_BGR, np.uint8)
    if com_agua:
        bgr[LAMINA[0] : LAMINA[1], LAMINA[0] : LAMINA[1]] = AGUA_BGR
    ok, dados = cv2.imencode(".png", bgr)
    assert ok
    return dados.tobytes()


def captura(borda: tuple[int, int] = BORDA, **extra: object) -> dict:
    """Os parâmetros como a plataforma os envia: 1 grau = 1 pixel, norte em cima, contorno na borda."""
    a, b = borda
    return {
        "metersPerPixel": ESCALA,
        "width": LADO_PX,
        "height": LADO_PX,
        "bbox": {"west": 0, "east": LADO_PX, "north": 0, "south": -LADO_PX},
        "polygon": [[a, -a], [b, -a], [b, -b], [a, -b], [a, -a]],
        **extra,
    }


def analyze(params: dict | None, imagem: bytes) -> dict:
    up = UploadFile(filename="x.png", file=io.BytesIO(imagem))
    return asyncio.run(main.analyze(image=up, params=json.dumps(params) if params is not None else None))


def recusa(params: dict | None, imagem: bytes) -> str:
    try:
        analyze(params, imagem)
    except HTTPException as erro:
        assert erro.status_code == 422, erro.status_code
        return str(erro.detail)
    raise AssertionError("era para recusar")


# Volume conferido à mão pelas fórmulas dele. Borda de 36,1 m, lâmina de 30 m, talude 1:
# folga = (36,1 - 30) / 2 = 3,05 m. Com 5 m de profundidade máxima sobra 1,95 m de água.
# Fundo de 30 - 2*1,95 = 26,1 m. Tronco: 1,95/3 * (900 + 681,21 + 30*26,1) = 1.536,7 m³.
r = analyze(captura(poolMaxDepthM=5, poolSlopeHV=1), png())
assert (r["summary"]["metric"], r["summary"]["unit"]) == ("volume_m3", "m³"), r["summary"]
assert abs(r["summary"]["value"] - 1536.7) / 1536.7 < 0.05, r["summary"]
assert r["source"].startswith("AçudeVisão: lâmina de ") and "índice de confiabilidade" in r["source"], r["source"]
assert r["warnings"] == [], r["warnings"]
assert r["overlay_png_base64"], "faltou a imagem com a máscara"
(d,) = r["detections"]
assert abs(d["x"] - 200) < 5 and abs(d["w"] - 300) < 10 and "score" not in d, d

# Sem profundidade e talude configurados valem os valores iniciais da tela dele (3,5 m e 1,0), com aviso:
# sobra 0,45 m de água, volume perto de 0,45/3 * (900 + 846,81 + 873) = 393 m³
padrao = analyze(captura(), png())
assert 250 < padrao["summary"]["value"] < 550, padrao["summary"]
assert "não configurados" in padrao["warnings"][0], padrao["warnings"]

# Contorno traçado em cima da lâmina: sai "cheio" por causa do desenho, e o aviso diz isso
cheio = analyze(captura(borda=LAMINA, poolMaxDepthM=5, poolSlopeHV=1), png())
assert any("limitado pelo desenho" in aviso for aviso in cheio["warnings"]), cheio["warnings"]

# Lâmina a 3 px da borda da imagem, com o contorno na imagem inteira: a faixa de solo não vira água.
# Sem a moldura, o fechamento da máscara dele enchia a faixa e a lâmina ocupava 100% do contorno.
bgr = np.full((LADO_PX, LADO_PX, 3), SOLO_BGR, np.uint8)
bgr[3:-3, 3:-3] = AGUA_BGR
ok, perto_da_borda = cv2.imencode(".png", bgr)
assert ok
encostada = analyze(captura(borda=(0, LADO_PX), poolMaxDepthM=5, poolSlopeHV=1), perto_da_borda.tobytes())
lamina_m2 = float(encostada["source"].split("lâmina de ")[1].split(" m²")[0].replace(".", "").replace(",", "."))
assert abs(lamina_m2 - (LADO_PX - 6) ** 2 * ESCALA**2) < 20, encostada["source"]
assert not any("limitado pelo desenho" in aviso for aviso in encostada["warnings"]), encostada["warnings"]

# Recusas, cada uma com o seu motivo. A primeira é do próprio algoritmo: contorno de 40 m para uma
# lâmina de 30 m pede folga de 5 m, mais que os 3,5 m de profundidade.
assert "incompatíveis" in recusa(captura(borda=(0, LADO_PX)), png())
assert "não identificou lâmina" in recusa(captura(), png(com_agua=False))
assert "não é uma imagem" in recusa(captura(), b"isto nao e uma imagem")
assert "sem o tamanho do pixel e sem o contorno da área" in recusa(None, png())
assert "chegou sem o contorno da área," in recusa({"metersPerPixel": ESCALA}, png())
assert "chegou sem o tamanho do pixel," in recusa({**captura(), "metersPerPixel": None}, png())

# Entradas malformadas ou absurdas viram recusa, nunca erro interno nem número
assert "sem o tamanho do pixel" in recusa({**captura(), "metersPerPixel": float("inf")}, png())
assert "sem o contorno" in recusa({**captura(), "polygon": [[1e20, 0], [0, 1e20], [1e20, 1e20]]}, png())
assert "sem o contorno" in recusa({**captura(), "polygon": [["a", "b"], ["c", "d"], ["e", "f"]]}, png())
assert "sem o contorno" in recusa({**captura(), "bbox": "x"}, png())
absurdo = analyze(captura(poolMaxDepthM=1e308, poolSlopeHV=1), png())  # profundidade absurda conta como não configurada
assert "não configurados" in absurdo["warnings"][0], absurdo["warnings"]

print("ok: o adaptador devolve o volume do algoritmo e recusa com motivo")

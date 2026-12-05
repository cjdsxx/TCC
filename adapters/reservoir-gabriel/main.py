"""Adaptador da plataforma para o AçudeVisão do Gabriel (volume de reservatório escavado).

Implementa contracts/adapter.openapi.yaml em cima de `reservoir_cv.py` (repositório
gabrielborem-source/TCC-acudeVis-o), copiado para a imagem sem alteração. A tela Streamlit
dele (`app.py`) fica de fora: daqui só o cálculo é chamado.

O algoritmo pede quatro dados além da imagem, e a plataforma tem todos:
  - tamanho do pixel: vem da captura (`metersPerPixel`);
  - contorno do reservatório: é o contorno que o usuário desenhou (`polygon`, `bbox`, `width`,
    `height`); vira a região de interesse (ROI) dele, para o que está em volta não entrar;
  - área na borda: é a área desse contorno, medida nos pixels da captura, a mesma base em que
    o algoritmo mede a lâmina;
  - profundidade máxima e talude: configurações do reservatório (`poolMaxDepthM`, `poolSlopeHV`);
    sem elas valem os valores iniciais da tela dele, e o resultado leva um aviso.

Quando o algoritmo não chega a um volume (sem lâmina dentro do contorno, geometria
incompatível) ou faltam o tamanho do pixel ou o contorno, a análise é recusada com o motivo.
Não há número substituto.

Não ligado daqui: a leitura da barra de escala do Google Earth
(`auto_calibrate_google_earth_scale`), que depende do Tesseract.
"""

from __future__ import annotations

import base64
import json
import math
from typing import Any

import cv2
import numpy as np
from fastapi import FastAPI, File, Form, HTTPException, UploadFile

import reservoir_cv

# Versão do repositório dele copiada para a imagem (ele não numera versões)
ACUDEVISAO_COMMIT = "ec1f24e"

# Valores iniciais da tela dele (app.py): geometria, perfil "Verde / algal" e suavização
DEFAULT_MAX_DEPTH_M = 3.5
DEFAULT_SLOPE_HV = 1.0
WATER_PROFILE = "verde"
HSV = (30, 100, 30, 20)  # matiz mínima e máxima, saturação mínima, brilho mínimo
BLUR_SIZE = 5

# Acima disto um parâmetro numérico não é medida de reservatório nem coordenada de imagem
MAX_PARAM = 10_000.0
MAX_COORD_PX = 100_000.0
# Lâmina que ocupa o contorno inteiro: o volume passa a refletir o desenho, e não o nível
FULL_CONTOUR_RATIO = 0.98
# O fechamento da máscara dele alcança 4 px e trata a borda da imagem como neutra: uma faixa de solo de
# até 4 px entre a lâmina e a borda vira água. Uma moldura de 8 px, cópia da borda, afasta a borda dali.
MOLDURA_PX = 8

app = FastAPI(title="reservoir-gabriel")


@app.get("/health")
def health() -> dict[str, str]:
    return {"type": "pool_capacity", "name": "AçudeVisão (Gabriel)", "version": ACUDEVISAO_COMMIT}


def _parse_params(raw: str | None) -> dict[str, Any]:
    if not raw:
        return {}
    try:
        data = json.loads(raw)
    except ValueError:
        return {}
    return data if isinstance(data, dict) else {}


def _positivo(p: dict[str, Any], chave: str) -> float | None:
    """Número finito entre 0 e MAX_PARAM; qualquer outra coisa conta como ausente."""
    try:
        valor = float(p.get(chave) or 0)
    except (TypeError, ValueError):
        return None
    return valor if math.isfinite(valor) and 0 < valor <= MAX_PARAM else None


def _br(valor: float, casas: int = 1) -> str:
    """Número com ponto de milhar e vírgula decimal, como a plataforma mostra."""
    return f"{valor:,.{casas}f}".replace(",", " ").replace(".", ",").replace(" ", ".")


def _recusar(motivo: str) -> HTTPException:
    return HTTPException(status_code=422, detail=motivo[:1000])


def _contorno_em_pixels(p: dict[str, Any]) -> list[tuple[float, float]] | None:
    """Contorno da área (lng/lat) nos pixels da captura, ou None se não vier ou vier malformado."""
    try:
        bbox, anel = p["bbox"], p["polygon"]
        # ponytail: linear em latitude; a diferença para Mercator é < 0,1 px em áreas de poucos km
        sx = float(p["width"]) / (bbox["east"] - bbox["west"])
        sy = float(p["height"]) / (bbox["north"] - bbox["south"])
        pontos = [((float(lng) - bbox["west"]) * sx, (bbox["north"] - float(lat)) * sy) for lng, lat in anel]
    except (KeyError, TypeError, ValueError, ZeroDivisionError):
        return None
    dentro_do_limite = all(math.isfinite(c) and abs(c) <= MAX_COORD_PX for ponto in pontos for c in ponto)
    return pontos if len(pontos) >= 3 and dentro_do_limite else None


def _png_base64(rgb: np.ndarray) -> str:
    ok, png = cv2.imencode(".png", cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR))
    if not ok:
        raise RuntimeError("OpenCV não conseguiu codificar a imagem com a máscara")
    return base64.b64encode(png.tobytes()).decode()


@app.post("/analyze")
async def analyze(image: UploadFile = File(...), params: str | None = Form(None)) -> dict[str, Any]:
    bgr = cv2.imdecode(np.frombuffer(await image.read(), np.uint8), cv2.IMREAD_COLOR)
    if bgr is None:
        raise _recusar("O arquivo enviado não é uma imagem que o algoritmo consiga abrir.")
    rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)

    p = _parse_params(params)
    escala = _positivo(p, "metersPerPixel")
    contorno = _contorno_em_pixels(p)
    faltam = [nome for nome, valor in (("o tamanho do pixel", escala), ("o contorno da área", contorno)) if valor is None]
    if escala is None or contorno is None:
        # Vale para a imagem avulsa, sem área: a plataforma não tem esses dados para mandar
        raise _recusar(
            f"A imagem chegou sem {' e sem '.join(faltam)}, e sem isso não há como medir o volume. "
            "Envie a imagem pela tela de uma área cadastrada."
        )

    roi = reservoir_cv.polygon_mask(rgb.shape[:2], contorno)
    contorno_px = int(np.count_nonzero(roi))
    if contorno_px == 0:
        raise _recusar("O contorno da área não cai dentro da imagem enviada.")
    # Borda e lâmina na mesma base, os pixels da imagem. A área geográfica do contorno difere da
    # rasterizada em 1 a 3%, e na conta dele 1% de área muda a profundidade em dezenas de centímetros.
    borda_m2 = contorno_px * escala**2

    avisos: list[str] = []
    profundidade = _positivo(p, "poolMaxDepthM")
    talude = _positivo(p, "poolSlopeHV")
    if profundidade is None or talude is None:
        avisos.append(
            f"Profundidade máxima ou talude não configurados: o volume usa {_br(profundidade or DEFAULT_MAX_DEPTH_M)} m "
            f"e talude {_br(talude or DEFAULT_SLOPE_HV)}. Configure os dois valores do reservatório."
        )

    m = MOLDURA_PX
    r = reservoir_cv.analyze(
        cv2.copyMakeBorder(rgb, m, m, m, m, cv2.BORDER_REPLICATE),
        escala,
        borda_m2,
        profundidade or DEFAULT_MAX_DEPTH_M,
        talude or DEFAULT_SLOPE_HV,
        HSV,
        roi_mask=cv2.copyMakeBorder(roi, m, m, m, m, cv2.BORDER_CONSTANT, value=0),
        blur_size=BLUR_SIZE,
        water_profile=WATER_PROFILE,
    )
    mascara = r.water_mask[m:-m, m:-m]
    if r.water_area_px == 0:
        raise _recusar("O algoritmo não identificou lâmina d'água dentro do contorno do reservatório.")
    if r.volume_m3 is None or r.water_area_m2 is None or r.depth_m is None or not math.isfinite(r.volume_m3):
        raise _recusar(" ".join(r.warnings) or "O algoritmo não chegou a um volume para esta imagem.")

    ocupacao = r.water_area_px / contorno_px
    if ocupacao >= FULL_CONTOUR_RATIO:
        avisos.append(
            f"A lâmina ocupa {ocupacao:.0%} do contorno. Se o contorno foi traçado por dentro da água, "
            "o volume fica limitado pelo desenho, e não pelo nível."
        )

    x, y, largura, altura = cv2.boundingRect(mascara)
    # O índice de confiabilidade dele (0 a 100) vai no texto da origem: não é acerto medido, e como
    # pontuação da detecção a tela o mostraria como "Confiança média"
    fonte = (
        f"AçudeVisão: lâmina de {_br(r.water_area_m2, 0)} m² ({ocupacao:.0%} do contorno), "
        f"profundidade estimada de {_br(r.depth_m, 2)} m, índice de confiabilidade {r.confidence}/100"
    )
    return {
        "summary": {"metric": "volume_m3", "value": round(float(r.volume_m3), 1), "unit": "m³"},
        "detections": [{"x": x + largura / 2, "y": y + altura / 2, "w": largura, "h": altura, "label": "lâmina d'água"}],
        "overlay_png_base64": _png_base64(reservoir_cv.overlay(rgb, mascara, r)),
        "source": fonte[:200],
        "warnings": [aviso[:500] for aviso in [*avisos, *r.warnings]][:10],
    }

"""Adaptador de contagem de árvores de eucalipto. Baseline clássico, sem aprendizado:

1. Índice de vegetação ExG (2G - R - B) e limiar de Otsu => máscara de copa
2. Transformada de distância + máximos locais => um pico por copa, mesmo com copas encostadas
3. Cada pico vira uma detecção

Implementa contracts/adapter.openapi.yaml. Param opcional: metersPerPixel (define o tamanho esperado da copa em px).
"""

import base64
import json

import cv2
import numpy as np
from fastapi import FastAPI, File, Form, HTTPException, UploadFile

CROWN_DIAMETER_M = 5.0  # eucalipto adulto em plantio comercial
DEFAULT_CROWN_PX = 8

app = FastAPI(title="eucalyptus-baseline")


@app.get("/health")
def health() -> dict[str, str]:
    return {"type": "eucalyptus_count", "name": "eucalyptus-baseline-opencv", "version": "0.1.0"}


def crown_px_from_params(params: str | None) -> int:
    if not params:
        return DEFAULT_CROWN_PX
    try:
        mpp = float(json.loads(params).get("metersPerPixel", 0))
    except (ValueError, AttributeError):
        return DEFAULT_CROWN_PX
    return max(3, round(CROWN_DIAMETER_M / mpp)) if mpp > 0 else DEFAULT_CROWN_PX


def count_trees(img_bgr: np.ndarray, crown_px: int) -> tuple[list[dict], np.ndarray]:
    b, g, r = cv2.split(img_bgr.astype(np.float32))
    exg = 2 * g - r - b
    exg_u8 = cv2.normalize(exg, None, 0, 255, cv2.NORM_MINMAX).astype(np.uint8)
    _, mask = cv2.threshold(exg_u8, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))

    dist = cv2.distanceTransform(mask, cv2.DIST_L2, 5)
    k = crown_px | 1  # ímpar
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))
    peaks = (dist == cv2.dilate(dist, kernel)) & (dist >= crown_px * 0.25)

    n, _, _, centroids = cv2.connectedComponentsWithStats(peaks.astype(np.uint8), connectivity=8)
    detections = []
    for i in range(1, n):  # 0 é o fundo
        cx, cy = centroids[i]
        radius = float(dist[int(cy), int(cx)])
        detections.append(
            {
                "x": round(float(cx), 1),
                "y": round(float(cy), 1),
                "w": crown_px,
                "h": crown_px,
                "label": "tree",
                "score": round(min(1.0, radius / (crown_px / 2)), 2),
            }
        )
    return detections, mask


def draw_overlay(img_bgr: np.ndarray, detections: list[dict], crown_px: int) -> str:
    overlay = img_bgr.copy()
    for d in detections:
        cv2.circle(overlay, (int(d["x"]), int(d["y"])), max(2, crown_px // 2), (0, 0, 255), 1)
    ok, png = cv2.imencode(".png", overlay)
    return base64.b64encode(png.tobytes()).decode("ascii") if ok else ""


@app.post("/analyze")
async def analyze(image: UploadFile = File(...), params: str | None = Form(None)) -> dict:
    data = await image.read()
    img = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_COLOR)
    if img is None:
        raise HTTPException(status_code=422, detail="Arquivo não é uma imagem decodificável")

    crown_px = crown_px_from_params(params)
    detections, _ = count_trees(img, crown_px)
    return {
        "summary": {"metric": "tree_count", "value": len(detections), "unit": "árvores"},
        "detections": detections,
        "overlay_png_base64": draw_overlay(img, detections, crown_px),
    }

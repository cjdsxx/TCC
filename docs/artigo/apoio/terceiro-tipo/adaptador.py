"""Adaptador de demonstração de um terceiro tipo de análise: fração da imagem com verde dominante.

Existe só para o experimento do artigo: medir o que a plataforma faz por um algoritmo que ela
não conhece. Cumpre o contrato (contracts/adapter.openapi.yaml) e não precisa de parâmetro algum.
O número não tem valor agronômico.
"""

import cv2
import numpy as np
from fastapi import FastAPI, File, Form, HTTPException, UploadFile

app = FastAPI(title="cobertura-verde")


@app.get("/health")
def health() -> dict[str, str]:
    return {"type": "green_cover", "name": "cobertura verde (demonstração)", "version": "0.1.0"}


@app.post("/analyze")
async def analyze(image: UploadFile = File(...), params: str | None = Form(None)) -> dict:
    bgr = cv2.imdecode(np.frombuffer(await image.read(), np.uint8), cv2.IMREAD_COLOR)
    if bgr is None:
        raise HTTPException(status_code=422, detail="O arquivo enviado não é uma imagem.")
    azul, verde, vermelho = (bgr[..., canal].astype(int) for canal in range(3))
    dominante = (verde > vermelho) & (verde > azul)
    return {
        "summary": {"metric": "green_cover", "value": round(float(dominante.mean()) * 100, 1), "unit": "%"},
        "source": "pixels em que o verde é o maior dos três canais",
    }

"""Adaptador simulado. Implementa o contrato (contracts/adapter.openapi.yaml)
devolvendo resultados sintéticos determinísticos a partir do hash da imagem.

Serve para validar a extensibilidade da plataforma sem modelo real.
O tipo de análise vem da variável de ambiente ADAPTER_TYPE.
"""

import hashlib
import os
import random

from fastapi import FastAPI, File, Form, HTTPException, UploadFile

PROFILES = {
    "eucalyptus_count": {"metric": "tree_count", "unit": "árvores", "low": 800, "high": 2500, "detections": 30},
    "pool_capacity": {"metric": "volume_m3", "unit": "m³", "low": 500, "high": 20000, "detections": 1},
}

ADAPTER_TYPE = os.environ.get("ADAPTER_TYPE", "")
if ADAPTER_TYPE not in PROFILES:
    raise SystemExit(f"ADAPTER_TYPE inválido: '{ADAPTER_TYPE}'. Use um de {sorted(PROFILES)}")

PROFILE = PROFILES[ADAPTER_TYPE]
app = FastAPI(title=f"stub-{ADAPTER_TYPE}")


@app.get("/health")
def health() -> dict[str, str]:
    return {"type": ADAPTER_TYPE, "name": f"stub-{ADAPTER_TYPE}", "version": "0.1.0"}


@app.post("/analyze")
async def analyze(image: UploadFile = File(...), params: str | None = Form(None)) -> dict:
    data = await image.read()
    if not data:
        raise HTTPException(status_code=422, detail="Imagem vazia")

    # Mesma imagem => mesmo resultado. Facilita teste e demonstração.
    rng = random.Random(hashlib.sha256(data).hexdigest())
    value = round(rng.uniform(PROFILE["low"], PROFILE["high"]), 2)
    detections = [
        {
            "x": rng.randint(0, 1000),
            "y": rng.randint(0, 1000),
            "w": rng.randint(8, 40),
            "h": rng.randint(8, 40),
            "label": PROFILE["metric"],
            "score": round(rng.uniform(0.6, 0.99), 2),
        }
        for _ in range(PROFILE["detections"])
    ]
    return {
        "summary": {
            "metric": PROFILE["metric"],
            "value": value,
            "unit": PROFILE["unit"],
            "error": round(value * 0.1, 2),
        },
        "detections": detections,
    }

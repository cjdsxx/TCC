"""Adaptador do painel para o modelo de contagem de eucalipto do Marcelo.

Implementa contracts/adapter.openapi.yaml em cima do pacote `contagem_eucalipto`
(repositório Marcelo-Henrique-12/tcc), instalado como biblioteca na imagem.

O trabalho dele estima DENSIDADE (árvores/ha) por talhão a partir da textura da
imagem CBERS-4A de 2 m; copa individual não é resolvível nessa resolução. Por isso
este adaptador devolve a contagem como densidade × área, sem lista de detecções.

Duas fontes, na ordem:
1. `contagem_eucalipto.aplicacao.estimar_talhoes(modelo, cena, talhoes)` quando o
   módulo dele existir (previsto na semana 6 do cronograma dele).
2. Enquanto não existe: densidade mediana das parcelas anotadas em
   `dados/anotacoes/contagens.csv`, se houver; senão a densidade de plantio
   informada em `params.expectedTreesPerHa` (padrão 1667, espaçamento 3×2 m),
   marcada como estimativa de referência com erro alto.

A imagem que o painel envia (captura Esri ou upload) é ignorada: o modelo dele lê a
cena CBERS pelo bbox. A verdade de campo e a cena ficam no repositório dele.
"""

from __future__ import annotations

import json
import os
import statistics
from pathlib import Path
from typing import Any

from fastapi import FastAPI, File, Form, HTTPException, UploadFile

CONTAGENS_CSV = Path(os.environ.get("MARCELO_CONTAGENS_CSV", "/marcelo/dados/anotacoes/contagens.csv"))
DEFAULT_TREES_PER_HA = 1667.0
# Erro relativo assumido quando só há a densidade de plantio como referência
REFERENCE_ERROR_RATIO = 0.25

app = FastAPI(title="eucalyptus-marcelo")


def _version() -> str:
    try:
        from importlib.metadata import version

        return version("contagem-eucalipto")
    except Exception:  # noqa: BLE001 - só informativo
        return "desconhecida"


@app.get("/health")
def health() -> dict[str, str]:
    return {"type": "eucalyptus_count", "name": "contagem_eucalipto (Marcelo)", "version": _version()}


def _parse_params(raw: str | None) -> dict[str, Any]:
    if not raw:
        return {}
    try:
        data = json.loads(raw)
    except ValueError:
        return {}
    return data if isinstance(data, dict) else {}


def _densidade_anotada() -> tuple[float, float, int] | None:
    """Mediana e dispersão da densidade nas parcelas plausíveis já contadas por ele."""
    if not CONTAGENS_CSV.exists():
        return None
    import csv

    with CONTAGENS_CSV.open(encoding="utf-8") as f:
        linhas = [r for r in csv.DictReader(f) if r.get("plausivel", "").lower() in ("true", "1")]
    valores = [float(r["densidade_ha"]) for r in linhas if r.get("densidade_ha")]
    if len(valores) < 3:
        return None
    mediana = statistics.median(valores)
    desvio = statistics.pstdev(valores)
    return mediana, desvio, len(valores)


def _estimar_pelo_modelo(bbox: dict[str, float]) -> tuple[float, float] | None:
    """Chama o módulo de aplicação dele, se já existir. Devolve (árvores/ha, erro/ha)."""
    try:
        from contagem_eucalipto import aplicacao
    except ImportError:
        return None
    estimar = getattr(aplicacao, "estimar_talhoes", None)
    if estimar is None:
        return None
    # ponytail: a assinatura final dele ainda não existe; adaptar aqui quando ele publicar
    try:
        relatorio = estimar(modelo=None, cena=None, talhoes=bbox)
    except Exception as erro:  # noqa: BLE001 - o modelo dele pode falhar por falta de cena/modelo treinado
        raise HTTPException(status_code=503, detail=f"modelo do Marcelo indisponível: {erro}") from erro
    densidade = getattr(relatorio, "densidade_ha", None)
    erro = getattr(relatorio, "erro_ha", 0.0)
    return (float(densidade), float(erro)) if densidade is not None else None


@app.post("/analyze")
async def analyze(image: UploadFile = File(...), params: str | None = Form(None)) -> dict[str, Any]:
    await image.read()  # a imagem do painel não é usada; o modelo lê a cena CBERS pelo bbox
    p = _parse_params(params)
    area_ha = float(p.get("areaHa") or 0)
    if area_ha <= 0:
        raise HTTPException(status_code=422, detail="params.areaHa é obrigatório: a estimativa é por hectare")
    bbox = p.get("bbox") if isinstance(p.get("bbox"), dict) else {}

    fonte: str
    estimado = _estimar_pelo_modelo(bbox)
    if estimado is not None:
        densidade, erro_ha, fonte = estimado[0], estimado[1], "modelo"
    else:
        anotada = _densidade_anotada()
        if anotada is not None:
            densidade, erro_ha, fonte = anotada[0], anotada[1], f"parcelas anotadas (n={anotada[2]})"
        else:
            densidade = float(p.get("expectedTreesPerHa") or DEFAULT_TREES_PER_HA)
            erro_ha, fonte = densidade * REFERENCE_ERROR_RATIO, "densidade de plantio de referência"

    return {
        "summary": {
            "metric": "tree_count",
            "value": round(densidade * area_ha),
            "unit": "árvores",
            "error": round(erro_ha * area_ha),
        },
        "detections": [],
        "source": fonte,
        "densityPerHa": round(densidade, 1),
    }

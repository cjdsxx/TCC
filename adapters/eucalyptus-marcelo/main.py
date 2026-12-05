"""Adaptador do painel para a contagem de eucalipto do Marcelo.

Implementa contracts/adapter.openapi.yaml em cima do pacote `contagem_eucalipto`
(repositório Marcelo-Henrique-12/tcc), instalado como biblioteca na imagem.

Desde 15/11/2026 o foco do trabalho dele é a **contagem direta**: achar cada copa numa
imagem de alta resolução, medir o plantio (direção e espaçamentos) e marcar as falhas.
O painel já captura a área (Esri, ~0,6 m/px) e envia junto o contorno do talhão, então
este adaptador chama `contagem_direta.contar.contar_zona` nessa imagem.

Quando a imagem não deixa contar (pixel acima do limite dele e linhas de plantio não
encontradas, sem contorno, talhão pequeno demais), o número do próprio modelo não é
devolvido: sai a densidade de plantio × área, marcada como referência em `source`, com o
motivo da recusa em `warnings`.

Não usado daqui: a estimativa a 2 m (`aplicacao.talhao`), que é a linha de base do artigo
dele e depende da cena CBERS e de um modelo treinado guardados no MySQL da máquina dele.
"""

from __future__ import annotations

import base64
import json
from typing import Any

import numpy as np
from fastapi import FastAPI, File, Form, HTTPException, UploadFile

DEFAULT_TREES_PER_HA = 1667.0
# Erro relativo assumido quando só há a densidade de plantio como referência
REFERENCE_ERROR_RATIO = 0.25

# Erro médio por talhão da contagem direta, medido por ele em plantios simulados
# (documentacao/sprints/sprint-erro-da-contagem-direta.md, 11/11/2026), por tamanho de pixel.
# ponytail: é erro de simulação, não de campo; trocar quando ele medir em imagem real.
ESCALAS_M_PX = (0.1, 0.3, 0.5, 1.0)
ERRO_SOZINHO = (0.068, 0.119, 0.199, 0.434)
ERRO_COM_ESPACAMENTO = (0.031, 0.039, 0.098, 0.451)

COR_ARVORE = (255, 221, 0)
COR_PRESUMIDA = (255, 140, 0)
COR_FALHA = (230, 30, 30)

app = FastAPI(title="eucalyptus-marcelo")


class ImagemNaoServe(Exception):
    """A contagem direta não pôde ser feita nesta imagem; a mensagem é o motivo, para o usuário."""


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


def _br(valor: float, casas: int = 2) -> str:
    """Número com vírgula decimal, como o painel mostra."""
    return f"{valor:.{casas}f}".replace(".", ",")


def _poligono_em_pixels(p: dict[str, Any]):
    """Contorno do talhão (lng/lat) nos pixels da captura, ou None se os parâmetros não vierem."""
    from shapely.geometry import Polygon

    try:
        bbox, anel = p["bbox"], p["polygon"]
        # ponytail: linear em latitude; a diferença para Mercator é < 0,1 px em áreas de poucos km
        sx = float(p["width"]) / (bbox["east"] - bbox["west"])
        sy = float(p["height"]) / (bbox["north"] - bbox["south"])
        poligono = Polygon([((lng - bbox["west"]) * sx, (bbox["north"] - lat) * sy) for lng, lat in anel])
    except (KeyError, TypeError, ValueError, ZeroDivisionError):
        return None
    return poligono if poligono.is_valid and poligono.area > 0 else None


def _desenhar(rgb: np.ndarray, pontos: dict[str, list[list[float]]], raio: int) -> str:
    """A captura com as marcas por cima, em PNG base64: anel = árvore, disco vermelho = falha."""
    import imageio.v3 as iio
    from skimage.draw import circle_perimeter, disk

    tela = rgb.copy()
    forma = tela.shape[:2]
    for chave, cor in (("arvores", COR_ARVORE), ("isoladas", COR_ARVORE), ("presumidas", COR_PRESUMIDA)):
        for x, y in pontos[chave]:
            tela[circle_perimeter(round(y), round(x), raio, shape=forma)] = cor
    for x, y in pontos["falhas"]:
        tela[disk((y, x), raio + 1.5, shape=forma)] = COR_FALHA
    return base64.b64encode(iio.imwrite("<bytes>", tela, extension=".png")).decode()


def _contar_na_imagem(imagem: bytes, p: dict[str, Any]) -> dict[str, Any]:
    """Contagem direta do Marcelo na captura do painel, dentro do contorno do talhão."""
    import imageio.v3 as iio
    from contagem_eucalipto.contagem_direta import contar, escala as regua, plantio

    poligono = _poligono_em_pixels(p)
    escala = float(p.get("metersPerPixel") or 0)
    if poligono is None or escala <= 0:
        raise ImagemNaoServe("A contagem direta precisa do contorno do talhão e da escala da imagem.")
    try:
        rgb = np.asarray(iio.imread(imagem))[..., :3]
    except Exception as erro:  # noqa: BLE001 - qualquer falha de leitura é arquivo inválido para o modelo
        raise ImagemNaoServe("O arquivo enviado não é uma imagem que o modelo consiga abrir.") from erro
    na_linha = float(p["treeSpacingM"]) if p.get("treeSpacingM") else None
    try:
        zona = contar.contar_zona(rgb.astype(np.float32), escala, poligono, "talhao", na_linha_m=na_linha)
    except ValueError as erro:  # talhão fora da imagem ou pequeno demais para o detector dele
        raise ImagemNaoServe(f"O modelo não conseguiu ler o talhão: {erro}.") from erro

    # Os dois sinais de alerta do próprio modelo juntos: pixel acima do limite e copas sem linha
    medido = zona.plantio
    if escala > regua.ESCALA_MAXIMA_PARA_CONTAR and (medido is None or not medido.confiavel):
        confianca = _br(medido.confianca) if medido else "não medida"
        raise ImagemNaoServe(
            f"A imagem não tem resolução para contar árvore por árvore: com {_br(escala)} m por pixel as copas "
            f"não se separam e as linhas de plantio não foram encontradas (confiança {confianca}; mínimo "
            f"{_br(plantio.CONFIANCA_MINIMA)}). O modelo precisa de imagem com "
            f"{_br(regua.ESCALA_MAXIMA_PARA_CONTAR, 1)} m por pixel ou menos."
        )

    resumo, pontos = zona.resumo(), zona.pontos()
    erros = ERRO_COM_ESPACAMENTO if na_linha else ERRO_SOZINHO
    erro = float(np.interp(escala, ESCALAS_M_PX, erros))
    fonte = f"contagem direta na imagem de {_br(escala)} m/px"
    if medido is not None and medido.confiavel:
        fonte += f" · plantio medido {_br(resumo['entre_linhas_m'])} × {_br(resumo['na_linha_m'])} m"
    raio = max(round(resumo["diametro_copa_m"] / escala / 2), 2)
    return {
        "summary": {
            "metric": "tree_count",
            "value": resumo["arvores_contadas"],
            "unit": "árvores",
            "error": round(resumo["arvores_contadas"] * erro),
        },
        # Só as falhas viram detecção: é o que se localiza em campo; as árvores vão no desenho
        "detections": [{"x": x, "y": y, "label": "falha"} for x, y in pontos["falhas"]],
        "overlay_png_base64": _desenhar(rgb, pontos, raio),
        "source": fonte[:200],
        "warnings": [aviso[:500] for aviso in resumo["avisos"]][:10],
    }


@app.post("/analyze")
async def analyze(image: UploadFile = File(...), params: str | None = Form(None)) -> dict[str, Any]:
    imagem = await image.read()
    p = _parse_params(params)
    area_ha = float(p.get("areaHa") or 0)
    if area_ha <= 0:
        raise HTTPException(
            status_code=422,
            detail="Sem a área do talhão não há o que contar: analise por uma área cadastrada.",
        )

    try:
        return _contar_na_imagem(imagem, p)
    except ImagemNaoServe as motivo:
        densidade = float(p.get("expectedTreesPerHa") or DEFAULT_TREES_PER_HA)
        return {
            "summary": {
                "metric": "tree_count",
                "value": round(densidade * area_ha),
                "unit": "árvores",
                "error": round(densidade * REFERENCE_ERROR_RATIO * area_ha),
                "basis": "reference",
            },
            "detections": [],
            "source": "densidade de plantio de referência",
            "warnings": [
                str(motivo)[:500],
                "O número mostrado é a densidade planejada × área, não uma contagem.",
            ],
        }

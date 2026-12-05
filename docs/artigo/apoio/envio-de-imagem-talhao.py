"""Envia a um talhão a "imagem do mês" de 0,3 m por pixel e mostra o que a plataforma calcula dela.

É o caminho do usuário: o mesmo pedido que o formulário "Enviar imagem do mês" faz
(POST /api/analyses com o tipo, a área e a imagem, sem parâmetros). O servidor deduz o tamanho
do pixel das dimensões da imagem e do retângulo da área e monta os parâmetros que o adaptador
de contagem recebe na captura por satélite.

A imagem é o plantio sintético de experimento-pixel.py (plantio-sintetico-03.png, 2.403 covas,
2.280 árvores vivas, 5,1% de falhas), recortado na zona plantada de 120 x 120 m, que é o talhão.

Uso, com o sistema no ar:   python docs/artigo/apoio/envio-de-imagem-talhao.py [--manter]
Sem --manter, o talhão de teste e as análises dele são apagados no fim.
"""
import base64
import json
import math
import pathlib
import sys
import time
import urllib.error
import urllib.request
import uuid

import fitz  # PyMuPDF, só para recortar o PNG

API = "http://localhost:3000/api"
PASTA = pathlib.Path(__file__).parent
NOME = "Talhão sintético (experimento)"
CENTRO = (-42.845, -17.790)  # [lng, lat], na região de demonstração e fora das seis áreas
METROS_POR_GRAU = 40_075_016.686 / 360  # o mesmo valor que o servidor usa
COVAS, VIVAS = 2403, 2280  # do gerador, em experimento-pixel-2026-11-24.txt


def pedir(metodo, caminho, corpo=None, cabecalhos=None):
    pedido = urllib.request.Request(API + caminho, data=corpo, method=metodo, headers=cabecalhos or {})
    try:
        with urllib.request.urlopen(pedido, timeout=60) as resposta:
            dados = resposta.read()
            return resposta.status, (json.loads(dados) if dados else None)
    except urllib.error.HTTPError as erro:
        return erro.code, json.loads(erro.read() or b"null")


def formulario(campos, nome_arquivo, imagem):
    limite = uuid.uuid4().hex
    partes = [
        f'--{limite}\r\nContent-Disposition: form-data; name="{nome}"\r\n\r\n{valor}\r\n'.encode()
        for nome, valor in campos.items()
    ]
    partes.append(
        f'--{limite}\r\nContent-Disposition: form-data; name="image"; filename="{nome_arquivo}"\r\n'
        f"Content-Type: image/png\r\n\r\n".encode() + imagem + b"\r\n"
    )
    return b"".join(partes) + f"--{limite}--\r\n".encode(), {"Content-Type": f"multipart/form-data; boundary={limite}"}


def recortar(caminho, x0, y0, x1, y1):
    inteira = fitz.Pixmap(str(caminho))
    janela = fitz.IRect(x0, y0, x1, y1)
    recorte = fitz.Pixmap(inteira.colorspace, janela, inteira.alpha)
    recorte.copy(inteira, janela)
    return recorte.tobytes("png"), recorte.width, recorte.height


def quadrado(lado_m):
    lng, lat = CENTRO
    d_lat = lado_m / 2 / METROS_POR_GRAU
    d_lng = lado_m / 2 / (METROS_POR_GRAU * math.cos(math.radians(lat)))
    anel = [[lng - d_lng, lat - d_lat], [lng + d_lng, lat - d_lat], [lng + d_lng, lat + d_lat], [lng - d_lng, lat + d_lat]]
    return {"type": "Polygon", "coordinates": [anel + [anel[0]]]}


def enviar(area_id, nome_arquivo, imagem):
    corpo, cabecalhos = formulario({"type": "eucalyptus_count", "plotId": area_id}, nome_arquivo, imagem)
    return pedir("POST", "/analyses", corpo, cabecalhos)


sintetico = json.loads((PASTA / "plantio-sintetico-03.json").read_text(encoding="utf-8"))
(x0, y0), (x1, y1) = sintetico["polygon"][0], sintetico["polygon"][2]
imagem, largura, altura = recortar(PASTA / "plantio-sintetico-03.png", round(x0), round(-y0), round(x1), round(-y1))
lado_m = largura * sintetico["metersPerPixel"]
print(f"imagem do mês: {largura} x {altura} px, zona plantada de {lado_m:.0f} x {lado_m:.0f} m; verdade do gerador: {COVAS} covas, {VIVAS} árvores, {(COVAS - VIVAS) / COVAS:.1%} de falhas")

for area in pedir("GET", "/plots")[1]:
    if area["name"] == NOME:
        pedir("DELETE", f"/plots/{area['id']}")
estado, area = pedir(
    "POST", "/plots", json.dumps({"name": NOME, "kind": "eucalyptus", "geometry": quadrado(lado_m)}).encode(), {"Content-Type": "application/json"}
)
assert estado == 201, area
print(f"talhão cadastrado: {area['areaHa']:.3f} ha, densidade planejada padrão de 1.667 árvores/ha")

# 1) imagem fora da proporção do retângulo: recusada no envio
estado, corpo = enviar(area["id"], "fora-de-proporcao.png", recortar(PASTA / "plantio-sintetico-03.png", 0, 0, 440, 220)[0])
print(f"imagem de 440 x 220 px: HTTP {estado}; {corpo.get('error')}")

# 2) imagem do mês, recortada no retângulo da área
inicio = time.monotonic()
estado, analise = enviar(area["id"], "plantio-do-mes.png", imagem)
assert estado == 202, analise
while analise["status"] in ("queued", "running"):
    time.sleep(0.5)
    analise = pedir("GET", f"/analyses/{analise['id']}")[1]
print(f"imagem de {largura} x {altura} px: {analise['status']} em {time.monotonic() - inicio:.1f} s; erro: {analise.get('error')}")
p = analise["params"] or {}
print(f"parâmetros que o servidor montou: {p.get('metersPerPixel'):.4f} m por pixel, {p.get('width')} x {p.get('height')} px, {p.get('areaHa'):.3f} ha")
resultado = analise.get("result") or {}
if resultado:
    resumo = resultado["summary"]
    print(f"resumo: {json.dumps(resumo, ensure_ascii=False)}")
    print(f"diferença para as {VIVAS} árvores do gerador: {(resumo['value'] - VIVAS) / VIVAS:+.1%}")
    print(f"origem: {resultado.get('source')}")
    print(f"avisos: {resultado.get('warnings')}")
    print(f"falhas localizadas: {len(resultado.get('detections') or [])}")
    if resultado.get("overlay_png_base64"):
        (PASTA / "envio-de-imagem-talhao-marcacoes.png").write_bytes(base64.b64decode(resultado["overlay_png_base64"]))

# 3) o que a plataforma calcula dessa leitura
leitura = pedir("GET", f"/plots/{area['id']}/insights")[1]
tipo = leitura["byType"].get("eucalyptus_count", {})
print(f"leitura mensal: {[(m['month'], m['value']) for m in tipo.get('monthly', [])]}; referência pendente: {tipo.get('latestReference')}")
for indicador in tipo.get("indicators", []):
    print(f"  {indicador['label']}: {indicador['value']} {indicador['unit']} ({indicador['status']})")
print(f"alertas: {[a['message'] for a in leitura['alerts']]}")

if "--manter" in sys.argv:
    print(f"talhão de teste mantido: {area['id']}; análise {analise['id']}")
else:
    pedir("DELETE", f"/plots/{area['id']}")
    print("talhão de teste e análises apagados")

"""Envia o plantio sintético de 0,3 m ao painel pelo caminho completo e mostra o que voltou.

Caminho: API do servidor -> fila -> trabalhador -> adaptador por HTTP -> conferência do
contrato -> histórico. É uma análise avulsa, sem área, e por isso não entra em nenhuma série
mensal. O script apaga a análise no fim e guarda a imagem com as marcações ao lado dele.

Antes, rode experimento-pixel.py, que grava plantio-sintetico-03.png e .json nesta pasta.
Uso, com o sistema no ar:   python docs/artigo/apoio/caminho-completo.py
"""
import base64
import json
import pathlib
import time
import urllib.request
import uuid

API = "http://localhost:3000/api"
PASTA = pathlib.Path(__file__).parent


def pedir(metodo, caminho, corpo=None, cabecalhos=None):
    pedido = urllib.request.Request(API + caminho, data=corpo, method=metodo, headers=cabecalhos or {})
    with urllib.request.urlopen(pedido, timeout=60) as resposta:
        dados = resposta.read()
        return json.loads(dados) if dados else None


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


params = (PASTA / "plantio-sintetico-03.json").read_text(encoding="utf-8")
corpo, cabecalhos = formulario(
    {"type": "eucalyptus_count", "params": params}, "plantio-sintetico-03.png", (PASTA / "plantio-sintetico-03.png").read_bytes()
)
inicio = time.monotonic()
analise = pedir("POST", "/analyses", corpo, cabecalhos)
while analise["status"] in ("queued", "running"):
    time.sleep(0.5)
    analise = pedir("GET", f"/analyses/{analise['id']}")
espera = time.monotonic() - inicio

print(f"estado: {analise['status']}, em {espera:.1f} s; erro: {analise.get('error')}")
resultado = analise.get("result") or {}
if resultado:
    print(f"resumo: {json.dumps(resultado['summary'], ensure_ascii=False)}")
    print(f"origem: {resultado.get('source')}")
    print(f"avisos: {resultado.get('warnings')}")
    print(f"covas vazias localizadas: {len(resultado.get('detections') or [])}")
    marcacoes = resultado.get("overlay_png_base64")
    print(f"imagem com as marcações: {'sim' if marcacoes else 'não'}")
    if marcacoes:
        (PASTA / "caminho-completo-marcacoes.png").write_bytes(base64.b64decode(marcacoes))
pedir("DELETE", f"/analyses/{analise['id']}")
print("análise de teste apagada")

"""O que a plataforma faz por um algoritmo que ela não conhece.

Com o terceiro adaptador no ar (ver compose.yml nesta pasta), envia uma imagem como análise
avulsa do tipo novo e mostra: o registro do adaptador, o caminho da análise até o histórico e
os dois pontos em que a plataforma recusa o tipo novo, que são os ligados ao tipo de área.

Uso: python rodar.py [--manter]     (--manter deixa a análise no histórico, para ver na interface)
"""

import json
import pathlib
import sys
import time
import urllib.error
import urllib.request
import uuid

API = "http://localhost:3000/api"
TIPO = "green_cover"
IMAGEM = pathlib.Path(__file__).resolve().parent.parent / "leitura-real-reservatorio-mascara.png"


def chamar(metodo: str, caminho: str, corpo: bytes | None = None, tipo: str = "application/json") -> tuple[int, object]:
    cabecalhos = {"Content-Type": tipo} if corpo is not None else {}
    pedido = urllib.request.Request(f"{API}{caminho}", data=corpo, method=metodo, headers=cabecalhos)
    try:
        with urllib.request.urlopen(pedido, timeout=60) as resposta:
            texto = resposta.read()
            return resposta.status, json.loads(texto) if texto else None
    except urllib.error.HTTPError as erro:
        return erro.code, json.loads(erro.read())


def formulario(campos: dict[str, str], arquivo: pathlib.Path) -> tuple[bytes, str]:
    limite = uuid.uuid4().hex
    partes = [f'--{limite}\r\nContent-Disposition: form-data; name="{nome}"\r\n\r\n{valor}\r\n'.encode() for nome, valor in campos.items()]
    partes.append(
        f'--{limite}\r\nContent-Disposition: form-data; name="image"; filename="{arquivo.name}"\r\nContent-Type: image/png\r\n\r\n'.encode()
        + arquivo.read_bytes()
        + f"\r\n--{limite}--\r\n".encode()
    )
    return b"".join(partes), f"multipart/form-data; boundary={limite}"


_, tipos = chamar("GET", "/analysis-types")
print("adaptadores registrados:")
for t in tipos:
    print(f"  {t['type']}: {t['name']} {t['version']}")
if not any(t["type"] == TIPO for t in tipos):
    raise SystemExit("o terceiro adaptador não está registrado; suba-o com o compose.yml desta pasta")

corpo, tipo_do_corpo = formulario({"type": TIPO}, IMAGEM)
inicio = time.perf_counter()
codigo, analise = chamar("POST", "/analyses", corpo, tipo_do_corpo)
print(f"\nanálise avulsa do tipo {TIPO}: a API respondeu {codigo}, estado {analise['status']}")
while analise["status"] in ("queued", "running"):
    time.sleep(0.25)
    _, analise = chamar("GET", f"/analyses/{analise['id']}")
print(f"estado final: {analise['status']}, em {time.perf_counter() - inicio:.2f} s neste roteiro")
print(f"resultado gravado: {json.dumps(analise['result'], ensure_ascii=False)}")
_, historico = chamar("GET", f"/analyses?type={TIPO}")
print(f"no histórico, filtrando pelo tipo novo: {len(historico)} análise(s)")

print("\nonde o tipo novo não entra:")
_, areas = chamar("GET", "/plots")
reservatorio = next(a for a in areas if a["kind"] == "reservoir")
codigo, resposta = chamar("POST", f"/plots/{reservatorio['id']}/analyses", json.dumps({"type": TIPO}).encode())
print(f"  leitura do tipo novo numa área de reservatório: {codigo} {resposta['error']}")
codigo, resposta = chamar("POST", "/plots", json.dumps({"name": "x", "kind": TIPO, "geometry": reservatorio["geometry"]}).encode())
print(f"  área de um terceiro tipo: {codigo} {str(resposta['error'])[:160]}")

if "--manter" not in sys.argv:
    chamar("DELETE", f"/analyses/{analise['id']}")
    print("\nanálise apagada do histórico")

"""Leitura real de um reservatório pela plataforma, com o AçudeVisão do Gabriel atrás do adaptador.

Cadastra na API um reservatório escavado que existe na região de demonstração (17,8000° S,
42,8658° W, ao lado de uma sede de fazenda), configura profundidade e talude, pede uma leitura
pela imagem de satélite e mostra o que voltou. A análise percorre o caminho comum: API, captura,
fila, trabalhador, adaptador, banco.

São dois contornos do mesmo reservatório:
  - justo: traçado à mão sobre o mosaico, cerca de um metro para fora da linha d'água;
  - largo: um retângulo que inclui o talude gramado em volta.
O algoritmo separa a água pela cor. No contorno largo a grama entra na lâmina, a conta de
profundidade dele não fecha e a análise termina recusada, com o motivo.

Profundidade (3,5 m) e talude (1,0) são os valores iniciais do algoritmo: não há medida de campo
deste reservatório, e por isso o volume serve para conferir o caminho, não o reservatório.

Uso, com o sistema no ar (docker compose up):
    python leitura-real-reservatorio.py            cadastra, lê, mostra e apaga as áreas
    python leitura-real-reservatorio.py --manter   deixa a área do contorno justo (para ver na interface)
"""

import base64
import json
import sys
import time
import urllib.error
import urllib.request

API = "http://localhost:3000/api"
JUSTO = [
    [-42.866528, -17.799998], [-42.866498, -17.799913], [-42.86639, -17.799842], [-42.866006, -17.799835],
    [-42.865291, -17.799845], [-42.865183, -17.799876], [-42.86509, -17.799927], [-42.865031, -17.800015],
    [-42.865026, -17.800237], [-42.865055, -17.800313], [-42.865115, -17.800363], [-42.865648, -17.800426],
    [-42.866185, -17.800485], [-42.866313, -17.800477], [-42.866414, -17.800431], [-42.866465, -17.800359],
    [-42.866524, -17.800109], [-42.866528, -17.799998],
]  # fmt: skip
LARGO = [[-42.866703, -17.799692], [-42.864844, -17.799692], [-42.864844, -17.80056], [-42.866703, -17.80056], [-42.866703, -17.799692]]
CONFIGURACOES = {"poolMaxDepthM": 3.5, "poolSlopeHV": 1.0}


def chamar(metodo: str, caminho: str, corpo: dict | None = None) -> dict | list | None:
    dados = json.dumps(corpo).encode() if corpo is not None else None
    cabecalhos = {"Content-Type": "application/json"} if dados is not None else {}
    pedido = urllib.request.Request(f"{API}{caminho}", data=dados, method=metodo, headers=cabecalhos)
    try:
        with urllib.request.urlopen(pedido, timeout=60) as resposta:
            texto = resposta.read()
    except urllib.error.HTTPError as erro:
        raise SystemExit(f"{metodo} {caminho} respondeu {erro.code}: {erro.read().decode()}") from erro
    return json.loads(texto) if texto else None


def ler(nome: str, contorno: list[list[float]], manter: bool) -> None:
    print(f"\n== {nome}")
    area = chamar("POST", "/plots", {"name": nome, "kind": "reservoir", "geometry": {"type": "Polygon", "coordinates": [contorno]}})
    print(f"área cadastrada: {area['areaHa'] * 10_000:.0f} m² na borda ({area['areaHa']:.3f} ha)")
    try:
        chamar("PATCH", f"/plots/{area['id']}", CONFIGURACOES)
        inicio = time.perf_counter()
        analise = chamar("POST", f"/plots/{area['id']}/analyses", {"type": "pool_capacity"})
        while analise["status"] in ("queued", "running"):
            time.sleep(0.25)
            analise = chamar("GET", f"/analyses/{analise['id']}")
        ate_o_resultado = time.perf_counter() - inicio

        p = analise["params"]
        print(f"captura: {p['width']} x {p['height']} px, {p['metersPerPixel']:.4f} m por pixel, {p['captureMs']} ms")
        print(f"estado: {analise['status']}; até o resultado neste roteiro: {ate_o_resultado:.2f} s")
        if analise["status"] != "done":
            print(f"motivo mostrado ao usuário: {analise['error']}")
            return
        r = analise["result"]
        print(f"resultado: {r['summary']['value']} {r['summary']['unit']} ({r['summary']['metric']})")
        print(f"origem: {r['source']}")
        print(f"avisos: {r.get('warnings')}")
        print(f"detecções: {json.dumps(r['detections'], ensure_ascii=False)}")
        with open("leitura-real-reservatorio-mascara.png", "wb") as arquivo:
            arquivo.write(base64.b64decode(r["overlay_png_base64"]))
        print("imagem com a máscara: leitura-real-reservatorio-mascara.png")

        indicadores = chamar("GET", f"/plots/{area['id']}/insights")["byType"]["pool_capacity"]
        print(f"leitura mensal: {[(m['month'], m['value']) for m in indicadores['monthly']]}")
        print(f"indicadores: {[(i['key'], i['value'], i['unit'], i['status']) for i in indicadores['indicators']]}")
    finally:
        if not manter:
            chamar("DELETE", f"/plots/{area['id']}")
            print("área apagada")


adaptador = next(a for a in chamar("GET", "/analysis-types") if a["type"] == "pool_capacity")
print(f"adaptador: {adaptador['name']} versão {adaptador['version']}")
ler("Reservatório real (experimento)", JUSTO, manter="--manter" in sys.argv)
ler("Reservatório real, contorno largo (experimento)", LARGO, manter=False)

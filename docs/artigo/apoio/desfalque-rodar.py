"""Envia à plataforma, mês a mês, as imagens de desfalque-gerar.py e registra o que ela mostra.

Para cada um dos cinco talhões sintéticos: cadastra o talhão (120 x 120 m), envia a imagem de cada
mês pelo mesmo pedido do formulário "Enviar imagem do mês", com a data da imagem, espera o
algoritmo de contagem concluir e lê os indicadores e os alertas que a plataforma calcula naquele
momento. Compara com a verdade do gerador: a contagem, a variação no mês, o alerta de queda e a
posição das falhas que o algoritmo marcou.

Uso, com o sistema no ar:   python docs/artigo/apoio/desfalque-rodar.py [--manter]
Sem --manter, os talhões de teste e as análises deles são apagados no fim.
"""
import json
import math
import statistics
import pathlib
import sys
import time
import urllib.error
import urllib.request
import uuid
from datetime import date

API = "http://localhost:3000/api"
PASTA = pathlib.Path(__file__).parent
IMAGENS = PASTA / "desfalque-imagens"
LADO_M = 120.0
METROS_POR_GRAU = 40_075_016.686 / 360  # o mesmo valor que o servidor usa
RAIO_FALHA_PX = 5  # 1,5 m a 0,3 m por pixel: menos que o espaçamento de 2 m na linha


def pedir(metodo, caminho, corpo=None, cabecalhos=None):
    pedido = urllib.request.Request(API + caminho, data=corpo, method=metodo, headers=cabecalhos or {})
    try:
        with urllib.request.urlopen(pedido, timeout=120) as resposta:
            dados = resposta.read()
            return resposta.status, (json.loads(dados) if dados else None)
    except urllib.error.HTTPError as erro:
        return erro.code, json.loads(erro.read() or b"null")


def formulario(campos, nome_arquivo, imagem):
    limite = uuid.uuid4().hex
    partes = [f'--{limite}\r\nContent-Disposition: form-data; name="{n}"\r\n\r\n{v}\r\n'.encode() for n, v in campos.items()]
    partes.append(
        f'--{limite}\r\nContent-Disposition: form-data; name="image"; filename="{nome_arquivo}"\r\n'
        f"Content-Type: image/png\r\n\r\n".encode() + imagem + b"\r\n"
    )
    return b"".join(partes) + f"--{limite}--\r\n".encode(), {"Content-Type": f"multipart/form-data; boundary={limite}"}


def quadrado(centro, lado_m):
    lng, lat = centro
    d_lat = lado_m / 2 / METROS_POR_GRAU
    d_lng = lado_m / 2 / (METROS_POR_GRAU * math.cos(math.radians(lat)))
    anel = [[lng - d_lng, lat - d_lat], [lng + d_lng, lat - d_lat], [lng + d_lng, lat + d_lat], [lng - d_lng, lat + d_lat]]
    return {"type": "Polygon", "coordinates": [anel + [anel[0]]]}


def esperar(analise):
    while analise["status"] in ("queued", "running"):
        time.sleep(0.3)
        analise = pedir("GET", f"/analyses/{analise['id']}")[1]
    return analise


def achadas(removidas, falhas):
    """Quantas árvores removidas têm uma falha marcada a menos de RAIO_FALHA_PX."""
    return sum(any(math.hypot(x - fx, y - fy) <= RAIO_FALHA_PX for fx, fy in falhas) for x, y in removidas)


verdade = json.loads((PASTA / "desfalque-verdade.json").read_text(encoding="utf-8"))
sementes = sorted({v["semente"] for v in verdade})
registros = []
criados = []
for i, semente in enumerate(sementes):
    nome = f"Desfalque sintético {semente} (experimento)"
    for area in pedir("GET", "/plots")[1]:
        if area["name"] == nome:
            pedir("DELETE", f"/plots/{area['id']}")
    centro = (-42.845 + 0.004 * i, -17.800)
    estado, area = pedir("POST", "/plots", json.dumps({"name": nome, "kind": "eucalyptus", "geometry": quadrado(centro, LADO_M)}).encode(), {"Content-Type": "application/json"})
    assert estado == 201, area
    criados.append(area["id"])
    anterior_vivas = None
    for v in (x for x in verdade if x["semente"] == semente):
        dia = f"{v['mes']}-15"
        corpo, cab = formulario({"type": "eucalyptus_count", "plotId": area["id"], "takenAt": dia}, v["arquivo"], (IMAGENS / v["arquivo"]).read_bytes())
        estado, analise = pedir("POST", "/analyses", corpo, cab)
        assert estado == 202, analise
        analise = esperar(analise)
        assert analise["status"] == "done", analise
        resumo = analise["result"]["summary"]
        falhas = [(d["x"], d["y"]) for d in analise["result"].get("detections") or [] if d.get("label") == "falha"]
        leitura = pedir("GET", f"/plots/{area['id']}/insights")[1]
        tipo = leitura["byType"]["eucalyptus_count"]
        indic = {ind["key"]: ind for ind in tipo["indicators"]}
        variacao = indic.get("treeChangePct")
        verdade_var = None if anterior_vivas is None else (v["vivas"] - anterior_vivas) / anterior_vivas * 100
        registros.append({
            "semente": semente, "mes": v["mes"], "perdaNoMes": v["perdaNoMes"],
            "vivas": v["vivas"], "covas": v["covas"], "contadas": resumo["value"], "basis": resumo.get("basis", "measured"),
            "erroContagemPct": (resumo["value"] - v["vivas"]) / v["vivas"] * 100,
            "variacaoVerdadePct": verdade_var,
            "variacaoPlataformaPct": variacao["value"] if variacao else None,
            "situacaoVariacao": variacao["status"] if variacao else None,
            "falhasPlantioPct": indic["plantingGapPct"]["value"] if "plantingGapPct" in indic else None,
            "falhasVerdadePct": (v["covas"] - v["vivas"]) / v["covas"] * 100,
            "alertas": [a["message"] for a in leitura["alerts"]],
            "suspeitas": [s["reason"] for s in tipo.get("suspect", [])],
            "mesesNaSerie": len(tipo["monthly"]),
            "removidas": len(v["removidasAteAgoraPx"]),
            "removidasComFalhaMarcada": achadas(v["removidasAteAgoraPx"], falhas),
            "falhasMarcadas": len(falhas),
        })
        anterior_vivas = v["vivas"]
        r = registros[-1]
        print(
            f"s{semente} {v['mes']}: perda {v['perdaNoMes']:.0%}; contadas {r['contadas']} (vivas {v['vivas']}, {r['erroContagemPct']:+.1f}%); "
            f"variação {r['variacaoPlataformaPct']}% (verdade {'-' if verdade_var is None else f'{verdade_var:.1f}'}%) {r['situacaoVariacao']}; "
            f"alertas {len(r['alertas'])}; suspeitas {len(r['suspeitas'])}; removidas c/ falha {r['removidasComFalhaMarcada']}/{r['removidas']}"
        )

hoje = date.today().isoformat()
(PASTA / f"desfalque-registros-{hoje}.json").write_text(json.dumps(registros, ensure_ascii=False, indent=1), encoding="utf-8")

# ---- Síntese: o alerta de queda aparece no mês do desfalque e só nele? ----
print("\nSÍNTESE")
for perda in (0.0, 0.02, 0.05, 0.10):
    grupo = [r for r in registros if r["perdaNoMes"] == perda and r["variacaoPlataformaPct"] is not None]
    alerta = [r for r in grupo if r["situacaoVariacao"] in ("warn", "bad")]
    critico = [r for r in grupo if r["situacaoVariacao"] == "bad"]
    erro_var = [abs(r["variacaoPlataformaPct"] - r["variacaoVerdadePct"]) for r in grupo]
    rotulo = "meses sem perda" if perda == 0 else f"meses com perda de {perda:.0%}"
    print(
        f"{rotulo}: {len(grupo)} leituras; alerta de queda em {len(alerta)} ({len(critico)} crítico); "
        f"diferença entre a variação mostrada e a verdadeira: mediana {statistics.median(erro_var):.1f} p.p., máximo {max(erro_var):.1f} p.p."
    )
erros = sorted(abs(r["erroContagemPct"]) for r in registros)
print(f"erro da contagem nas {len(erros)} leituras: mediana {statistics.median(erros):.1f}%, máximo {erros[-1]:.1f}%")
fim = [r for r in registros if r["mes"] == "2026-11"]
print(f"árvores das clareiras com falha marcada a até 1,5 m, em novembro: {sum(r['removidasComFalhaMarcada'] for r in fim)} de {sum(r['removidas'] for r in fim)}")
print(f"leituras barradas pela sanidade: {sum(len(r['suspeitas']) for r in registros)}; meses na série ao fim: {[r['mesesNaSerie'] for r in fim]}")

if "--manter" in sys.argv:
    print(f"talhões mantidos: {criados}")
else:
    for area_id in criados:
        pedir("DELETE", f"/plots/{area_id}")
    print("talhões de teste e análises apagados")

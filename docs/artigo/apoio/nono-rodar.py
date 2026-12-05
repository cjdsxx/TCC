"""Envia à plataforma, mês a mês, as imagens do nono ciclo (E6 e E7), fora do plano de análise do sétimo.

O envio é o de setimo-rodar.py, copiado para que aquele arquivo não mude: cada área de teste é cadastrada,
recebe a imagem de cada mês pelo mesmo pedido do formulário de envio, com a data do dia 15, e depois de cada
mês o roteiro grava o que a plataforma mostra. A plataforma é a do nono ciclo (regra da primeira leitura).
Os talhões de E6 têm uma área por condição de imagem; o pixel de cada imagem sai, como para o usuário, do
tamanho dela e do retângulo da área.

A fase "conferencia" reenvia as imagens de E2 e E3 do sétimo ciclo (desfalque2-imagens e secagem2-imagens)
e grava as leituras dos algoritmos, para conferir que são as mesmas dos registros do sétimo ciclo: o roteiro
daquele ciclo não conferia se havia código alterado.

Uso, com o sistema no ar (depois de nono-talhoes-gerar.py e nono-reservatorios-gerar.py):
    python docs/artigo/apoio/nono-rodar.py [talhoes|reservatorios|conferencia] [--manter]
Grava nono-talhoes-AAAA-MM-DD.json, nono-reservatorios-AAAA-MM-DD.json e nono-conferencia-AAAA-MM-DD.json.
"""
import json
import math
import pathlib
import subprocess
import sys
import time
import urllib.error
import urllib.request
import uuid
from datetime import date, datetime

API = "http://localhost:3000/api"
PASTA = pathlib.Path(__file__).parent
METROS_POR_GRAU = 40_075_016.686 / 360  # o mesmo valor que o servidor usa


def pedir(metodo, caminho, corpo=None, cabecalhos=None):
    pedido = urllib.request.Request(API + caminho, data=corpo, method=metodo, headers=cabecalhos or {})
    try:
        with urllib.request.urlopen(pedido, timeout=120) as resposta:
            dados = resposta.read()
            return resposta.status, (json.loads(dados) if dados else None)
    except urllib.error.HTTPError as erro:
        return erro.code, json.loads(erro.read() or b"null")


def json_corpo(dados):
    return json.dumps(dados).encode(), {"Content-Type": "application/json"}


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
        time.sleep(0.2)
        analise = pedir("GET", f"/analyses/{analise['id']}")[1]
    return analise


def ms(inicio, fim):
    return (datetime.fromisoformat(fim.replace("Z", "+00:00")) - datetime.fromisoformat(inicio.replace("Z", "+00:00"))).total_seconds() * 1000


def nova_area(nome, tipo, geometria, config):
    for area in pedir("GET", "/plots")[1]:
        if area["name"] == nome:
            pedir("DELETE", f"/plots/{area['id']}")
    estado, area = pedir("POST", "/plots", *json_corpo({"name": nome, "kind": tipo, "geometry": geometria}))
    assert estado == 201, area
    if config:
        assert pedir("PATCH", f"/plots/{area['id']}", *json_corpo(config))[0] == 200
    return area


def enviar(area_id, tipo, dia, arquivo, imagem):
    corpo, cab = formulario({"type": tipo, "plotId": area_id, "takenAt": dia}, arquivo, imagem)
    estado, analise = pedir("POST", "/analyses", corpo, cab)
    assert estado == 202, analise
    analise = esperar(analise)
    return analise, pedir("GET", f"/plots/{area_id}/insights")[1]


def resumo_da_tela(analise, leitura, tipo):
    t = leitura["byType"].get(tipo) or {}
    indic = {i["key"]: i for i in t.get("indicators", [])}
    return {
        "status": analise["status"],
        "erro": analise.get("error"),
        "valorLido": analise["result"]["summary"]["value"] if analise.get("result") else None,
        "basis": (analise.get("result") or {}).get("summary", {}).get("basis", "measured") if analise.get("result") else None,
        "msServidor": ms(analise["createdAt"], analise["finishedAt"]) if analise.get("finishedAt") else None,
        "indicadores": {k: {"valor": i["value"], "situacao": i["status"]} for k, i in indic.items()},
        "alertas": [{"nivel": a["level"], "texto": a["message"]} for a in leitura["alerts"]],
        "aConfirmar": t.get("pending"),
        "quedaConfirmada": t.get("confirmedDrop"),
        "barradas": len(t.get("suspect", [])),
        "mesesNaSerie": len(t.get("monthly", [])),
        "projecao": [f["value"] for f in t.get("forecast", [])],
        "esvaziaEm": (t.get("projection") or {}).get("reachesAt"),
        "detectadasFalha": sum(1 for d in ((analise.get("result") or {}).get("detections") or []) if d.get("label") == "falha"),
    }


def talhoes(criados):
    verdade = json.loads((PASTA / "nono-talhoes-verdade.json").read_text(encoding="utf-8"))
    chaves = list(dict.fromkeys((v["experimento"], v["condicao"], v["cenario"], v["semente"]) for v in verdade))
    registros = []
    for i, chave in enumerate(chaves):
        experimento, condicao, cenario, semente = chave
        area = nova_area(f"{experimento} {condicao} {cenario} s{semente} (experimento)", "eucalyptus", quadrado((-42.85 + 0.004 * i, -17.77), 120.0), None)
        criados.append(area["id"])
        for v in (x for x in verdade if (x["experimento"], x["condicao"], x["cenario"], x["semente"]) == chave):
            imagem = (PASTA / "nono-talhoes-imagens" / v["arquivo"]).read_bytes()
            analise, leitura = enviar(area["id"], "eucalyptus_count", f"{v['mes']}-15", v["arquivo"], imagem)
            r = {**v, **resumo_da_tela(analise, leitura, "eucalyptus_count")}
            registros.append(r)
            print(f"{experimento} {condicao} {cenario} s{semente} {v['mes']}: vivas {v['vivas']}, lidas {r['valorLido']} ({r['basis']}); "
                  f"alertas {[a['nivel'] for a in r['alertas']]}; a confirmar {bool(r['aConfirmar'])}; barradas {r['barradas']}; {r['msServidor'] or 0:.0f} ms")
    return registros


def reservatorios(criados):
    verdade = json.loads((PASTA / "nono-reservatorios-verdade.json").read_text(encoding="utf-8"))
    config = {"poolMaxDepthM": verdade["profundidadeM"], "poolSlopeHV": verdade["talude"], "poolCapacityM3": verdade["capacidade"]}
    registros = []
    for i, res in enumerate(verdade["reservatorios"]):
        area = nova_area(f"E7 {res['nome']} (experimento)", "reservoir", quadrado((-42.86 + 0.003 * i, -17.80), verdade["bordaM"]), config)
        criados.append(area["id"])
        for v in res["leituras"]:
            imagem = (PASTA / "nono-reservatorios-imagens" / v["arquivo"]).read_bytes()
            analise, leitura = enviar(area["id"], "pool_capacity", v["dia"], v["arquivo"], imagem)
            r = {"reservatorio": res["nome"], **v, **resumo_da_tela(analise, leitura, "pool_capacity")}
            registros.append(r)
            lido = "recusada" if r["valorLido"] is None else f"{r['valorLido']:,.0f}"
            print(f"{res['nome']} {v['dia']}: verdade {v['volume']:,.0f} m³, lido {lido}; {r['msServidor']:.0f} ms")
        # Conferência pela API: a mesma área com o consumo configurado (delta = 0) mostra a data que a
        # análise calcula com as funções da plataforma
        assert pedir("PATCH", f"/plots/{area['id']}", *json_corpo({"irrigationM3PerDay": res["c0"]}))[0] == 200
        tela = pedir("GET", f"/plots/{area['id']}/insights")[1]["byType"].get("pool_capacity") or {}
        registros.append({"reservatorio": res["nome"], "conferenciaApi": True, "c0": res["c0"], "esvaziaEm": (tela.get("projection") or {}).get("reachesAt")})
    return registros


def conferencia(criados):
    """Reenvia as imagens de E2 e E3 do sétimo ciclo, nas mesmas coordenadas de setimo-rodar.py, e grava só a
    leitura de cada uma. As coordenadas importam: em áreas de mesmo tamanho a -17,75° em vez de -17,79°, as
    contagens saíram de 0,5 a 1% maiores (nono-conferencia-outra-latitude-2026-12-05.json). O pixel calculado
    muda só na sétima casa decimal, e ele sozinho não explica a diferença: enviada direto ao adaptador com
    pixel de 0,299 a 0,301 m e o mesmo contorno, a mesma imagem deu a mesma contagem."""
    registros = []
    talhoes7 = json.loads((PASTA / "desfalque2-verdade.json").read_text(encoding="utf-8"))
    chaves = list(dict.fromkeys((v["cenario"], v["semente"]) for v in talhoes7))
    for i, (cenario, semente) in enumerate(chaves):
        area = nova_area(f"Conferência E2 {cenario} s{semente} (experimento)", "eucalyptus", quadrado((-42.85 + 0.004 * i, -17.79), 120.0), None)
        criados.append(area["id"])
        for v in (x for x in talhoes7 if (x["cenario"], x["semente"]) == (cenario, semente)):
            analise, _ = enviar(area["id"], "eucalyptus_count", f"{v['mes']}-15", v["arquivo"], (PASTA / "desfalque2-imagens" / v["arquivo"]).read_bytes())
            lido = analise["result"]["summary"]["value"] if analise.get("result") else None
            registros.append({"experimento": "E2", "cenario": cenario, "semente": semente, "mes": v["mes"], "valorLido": lido})
    reservatorios7 = json.loads((PASTA / "secagem2-verdade.json").read_text(encoding="utf-8"))
    config = {"poolMaxDepthM": reservatorios7["profundidadeM"], "poolSlopeHV": reservatorios7["talude"], "poolCapacityM3": reservatorios7["capacidade"]}
    for i, res in enumerate(reservatorios7["reservatorios"]):
        area = nova_area(f"Conferência E3 {res['nome']} (experimento)", "reservoir", quadrado((-42.86 + 0.003 * i, -17.82), reservatorios7["bordaM"]), config)
        criados.append(area["id"])
        for v in res["leituras"]:
            analise, _ = enviar(area["id"], "pool_capacity", v["dia"], v["arquivo"], (PASTA / "secagem2-imagens" / v["arquivo"]).read_bytes())
            lido = analise["result"]["summary"]["value"] if analise.get("result") else None
            registros.append({"experimento": "E3", "reservatorio": res["nome"], "dia": v["dia"], "status": analise["status"], "valorLido": lido})
    print(f"conferência: {len(registros)} leituras reenviadas")
    return registros


ROTEIROS = {"talhoes": talhoes, "reservatorios": reservatorios, "conferencia": conferencia}

commit = subprocess.run(["git", "rev-parse", "--short", "HEAD"], capture_output=True, text=True, cwd=PASTA).stdout.strip()
# ":(top)" faz os caminhos valerem a partir da raiz do repositório; sem ele, rodando da pasta apoio, o
# git não acha apps nem adapters e diz sempre que o código não mudou (defeito do setimo-rodar.py)
sujo = bool(subprocess.run(["git", "status", "--porcelain", "--", ":(top)apps", ":(top)adapters"], capture_output=True, text=True, cwd=PASTA).stdout.strip())
fases = [a for a in sys.argv[1:] if not a.startswith("--")] or ["talhoes", "reservatorios", "conferencia"]
criados: list[str] = []
hoje = date.today().isoformat()
for fase in fases:
    registros = ROTEIROS[fase](criados)
    saida = PASTA / f"nono-{fase}-{hoje}.json"
    saida.write_text(json.dumps({"commit": commit, "codigoAlterado": sujo, "registros": registros}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"gravado {saida.name} (commit {commit}{', com código alterado' if sujo else ''})")

if "--manter" in sys.argv:
    print(f"áreas mantidas: {criados}")
else:
    for area_id in criados:
        pedir("DELETE", f"/plots/{area_id}")
    print("áreas de teste e análises apagadas")

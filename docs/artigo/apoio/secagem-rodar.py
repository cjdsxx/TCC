"""Envia à plataforma, mês a mês, as imagens de secagem-gerar.py e compara a data de esvaziamento.

Cada reservatório sintético entra duas vezes, com as mesmas imagens: uma área com o consumo
diário configurado, em que a plataforma estima o esvaziamento pelo consumo, e outra sem, em que
ela usa a tendência das leituras. Depois de cada mês, lê a data prevista e a situação dos meses
até esvaziar e compara com a verdade do gerador: o dia em que o volume daquele mês acaba no
consumo constante. Calcula à parte, com as mesmas leituras, uma alternativa simples à reta de
todos os meses: a inclinação dos três últimos meses.

Uso, com o sistema no ar:   python docs/artigo/apoio/secagem-rodar.py [--manter]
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
from datetime import date, datetime, timedelta

API = "http://localhost:3000/api"
PASTA = pathlib.Path(__file__).parent
IMAGENS = PASTA / "secagem-imagens"
METROS_POR_GRAU = 40_075_016.686 / 360
DIAS_POR_MES = 30.44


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
        time.sleep(0.3)
        analise = pedir("GET", f"/analyses/{analise['id']}")[1]
    return analise


def situacao(meses):
    return "ok" if meses >= 3 else "warn" if meses >= 1 else "bad"


def dia_de(iso):
    return datetime.fromisoformat(iso.replace("Z", "+00:00")).date()


def ultimos_tres(monthly):
    """Esvaziamento pela inclinação das três últimas leituras mensais; None se não cai."""
    if len(monthly) < 3:
        return None
    pts = monthly[-3:]
    xs = [(dia_de(p["at"]) - dia_de(pts[0]["at"])).days for p in pts]
    ys = [p["value"] for p in pts]
    mx, my = sum(xs) / 3, sum(ys) / 3
    inclinacao = sum((x - mx) * (y - my) for x, y in zip(xs, ys)) / sum((x - mx) ** 2 for x in xs)
    if inclinacao >= 0:
        return None
    return dia_de(pts[-1]["at"]) + timedelta(days=ys[-1] / -inclinacao)


dados = json.loads((PASTA / "secagem-verdade.json").read_text(encoding="utf-8"))
nomes = list(dict.fromkeys(m["reservatorio"] for m in dados["meses"]))
registros, criados = [], []
for i, nome in enumerate(nomes):
    meses = [m for m in dados["meses"] if m["reservatorio"] == nome]
    areas = {}
    for j, modo in enumerate(("consumo", "tendência")):
        rotulo = f"Secagem {nome} por {modo} (experimento)"
        for area in pedir("GET", "/plots")[1]:
            if area["name"] == rotulo:
                pedir("DELETE", f"/plots/{area['id']}")
        centro = (-42.86 + 0.003 * i, -17.81 - 0.003 * j)
        estado, area = pedir("POST", "/plots", *json_corpo({"name": rotulo, "kind": "reservoir", "geometry": quadrado(centro, dados["bordaM"])}))
        assert estado == 201, area
        config = {"poolMaxDepthM": dados["profundidadeM"], "poolSlopeHV": dados["talude"], "poolCapacityM3": meses[0]["capacidade"]}
        if modo == "consumo":
            config["irrigationM3PerDay"] = meses[0]["consumo"]
        assert pedir("PATCH", f"/plots/{area['id']}", *json_corpo(config))[0] == 200
        areas[modo] = area["id"]
        criados.append(area["id"])

    for k, m in enumerate(meses):
        linha = {"reservatorio": nome, "dia": m["dia"], "volumeVerdade": m["volume"], "esvaziaVerdade": m["esvaziaEm"]}
        verdade_meses = (dia_de(m["esvaziaEm"]) - dia_de(m["dia"])).days / DIAS_POR_MES
        linha["situacaoVerdade"] = situacao(verdade_meses)
        for modo, area_id in areas.items():
            corpo, cab = formulario({"type": "pool_capacity", "plotId": area_id, "takenAt": m["dia"]}, m["arquivo"], (IMAGENS / m["arquivo"]).read_bytes())
            estado, analise = pedir("POST", "/analyses", corpo, cab)
            assert estado == 202, analise
            analise = esperar(analise)
            assert analise["status"] == "done", (nome, m["dia"], analise.get("error"))
            leitura = pedir("GET", f"/plots/{area_id}/insights")[1]
            tipo = leitura["byType"]["pool_capacity"]
            indic = {ind["key"]: ind for ind in tipo["indicators"]}
            previsto = tipo["projection"]["reachesAt"] if tipo["projection"] else None
            linha[modo] = {
                "volumeLido": analise["result"]["summary"]["value"],
                "esvaziaPrevisto": dia_de(previsto).isoformat() if previsto else None,
                "erroDias": (dia_de(previsto) - dia_de(m["esvaziaEm"])).days if previsto else None,
                "situacao": indic["monthsToEmpty"]["status"] if "monthsToEmpty" in indic else None,
                "suspeitas": len(tipo.get("suspect", [])),
                "projecao3Meses": [f["value"] for f in tipo["forecast"]],
                "ultimaVariacao": tipo["comparison"]["deltaPct"] if tipo["comparison"] else None,
            }
            if modo == "tendência":
                alt = ultimos_tres(tipo["monthly"])
                linha["ultimosTres"] = {"esvaziaPrevisto": alt.isoformat() if alt else None, "erroDias": (alt - dia_de(m["esvaziaEm"])).days if alt else None}
        registros.append(linha)
        c, t, u = linha["consumo"], linha["tendência"], linha["ultimosTres"]
        print(
            f"{nome} {m['dia']}: verdade {m['volume']:,.0f} m³, esvazia {m['esvaziaEm']} ({linha['situacaoVerdade']}); lido {c['volumeLido']:,.0f} m³ "
            f"({(c['volumeLido'] - m['volume']) / m['volume']:+.1%}); erro em dias: consumo {c['erroDias']}, tendência {t['erroDias']}, 3 últimos {u['erroDias']}; "
            f"situação consumo {c['situacao']}, tendência {t['situacao']}"
        )

hoje = date.today().isoformat()
(PASTA / f"secagem-registros-{hoje}.json").write_text(json.dumps(registros, ensure_ascii=False, indent=1), encoding="utf-8")


def resumo(rotulo, erros):
    erros = [abs(e) for e in erros if e is not None]
    faltam = "" if erros else "sem estimativa"
    if not erros:
        return f"{rotulo}: {faltam}"
    erros.sort()
    return f"{rotulo}: {len(erros)} estimativas; erro absoluto mediano {statistics.median(erros):g} dias, máximo {erros[-1]} dias"


print("\nSÍNTESE (estimativas a partir do segundo mês)")
erros_vol = sorted(abs(r["consumo"]["volumeLido"] - r["volumeVerdade"]) / r["volumeVerdade"] * 100 for r in registros)
print(f"erro do volume lido nas {len(erros_vol)} leituras: mediano {statistics.median(erros_vol):.1f}%, máximo {erros_vol[-1]:.1f}%")
# Antes da chuva: todos os meses dos que só secam e os meses até setembro dos que recebem recarga
antes = lambda r: r["reservatorio"].startswith("Seca") or r["dia"] < "2026-10"  # noqa: E731
for grupo, filtro in (("antes da chuva, nos quatro", antes), ("depois da chuva, nos dois com recarga", lambda r: not antes(r))):
    sel = [r for r in registros[1:] if filtro(r) and r["dia"] > "2026-04-15"]
    print(f"[{grupo}]")
    print("  " + resumo("pelo consumo configurado", [r["consumo"]["erroDias"] for r in sel]))
    print("  " + resumo("pela tendência de todas as leituras", [r["tendência"]["erroDias"] for r in sel]))
    print("  " + resumo("pela inclinação dos 3 últimos meses (alternativa)", [r["ultimosTres"]["erroDias"] for r in sel]))
for modo in ("consumo", "tendência"):
    certas = sum(r[modo]["situacao"] == r["situacaoVerdade"] for r in registros if r[modo]["situacao"] is not None)
    total = sum(r[modo]["situacao"] is not None for r in registros)
    print(f"situação dos meses até esvaziar igual à verdadeira, por {modo}: {certas} de {total}")
# A lista de suspeitas da plataforma acumula a série inteira: basta a última leitura de cada reservatório
ultimas = [r for r in registros if r["dia"] == "2026-11-15"]
print(f"leituras barradas pela sanidade (volume acima de 110% da capacidade), por reservatório: {[(r['reservatorio'], r['consumo']['suspeitas']) for r in ultimas]}")
acima = [r for r in registros if r["consumo"]["volumeLido"] > 1.1 * dados["meses"][0]["capacidade"]]
print(f"leituras do algoritmo acima de 110% da capacidade: {len(acima)}; todas barradas: {sum(r['consumo']['suspeitas'] for r in ultimas) == len(acima)}")

if "--manter" in sys.argv:
    print(f"áreas mantidas: {criados}")
else:
    for area_id in criados:
        pedir("DELETE", f"/plots/{area_id}")
    print("áreas de teste e análises apagadas")

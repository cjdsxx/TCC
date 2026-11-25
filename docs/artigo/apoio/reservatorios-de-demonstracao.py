"""O que uma "Nova leitura" devolveria em cada reservatório de demonstração, com o algoritmo real.

Para não mexer nas séries geradas, o roteiro cria uma área temporária com a mesma geometria e as
mesmas configurações de cada reservatório do seed, pede a leitura pela imagem de satélite, mostra o
desfecho e apaga a área. Só o Reservatório Sede fica sobre um reservatório que existe; os outros
três são retângulos sobre terra.

Uso, com o sistema no ar e os dados de demonstração carregados:
    python reservatorios-de-demonstracao.py
"""

import json
import time
import urllib.request

API = "http://localhost:3000/api"


def chamar(metodo: str, caminho: str, corpo: dict | None = None) -> dict | list | None:
    dados = json.dumps(corpo).encode() if corpo is not None else None
    cabecalhos = {"Content-Type": "application/json"} if dados is not None else {}
    pedido = urllib.request.Request(f"{API}{caminho}", data=dados, method=metodo, headers=cabecalhos)
    with urllib.request.urlopen(pedido, timeout=60) as resposta:
        texto = resposta.read()
    return json.loads(texto) if texto else None


for area in chamar("GET", "/plots"):
    if area["kind"] != "reservoir" or area["name"].startswith("tmp "):
        continue
    temporaria = chamar("POST", "/plots", {"name": f"tmp {area['name']}", "kind": "reservoir", "geometry": area["geometry"]})
    try:
        chamar("PATCH", f"/plots/{temporaria['id']}", area["settings"])
        analise = chamar("POST", f"/plots/{temporaria['id']}/analyses", {"type": "pool_capacity"})
        while analise["status"] in ("queued", "running"):
            time.sleep(0.25)
            analise = chamar("GET", f"/analyses/{analise['id']}")
        capacidade = area["settings"].get("poolCapacityM3")
        if analise["status"] == "done":
            r = analise["result"]
            print(f"{area['name']} (capacidade configurada {capacidade} m³): {r['summary']['value']} m³ | {r['source']} | avisos: {r.get('warnings')}")
        else:
            print(f"{area['name']} (capacidade configurada {capacidade} m³): RECUSADA | {analise['error']}")
    finally:
        chamar("DELETE", f"/plots/{temporaria['id']}")

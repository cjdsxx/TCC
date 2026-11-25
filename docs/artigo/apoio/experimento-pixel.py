"""O mesmo plantio sintético do teste do adaptador, visto com vários tamanhos de pixel.

Para cada tamanho de pixel, cinco sementes de ruído do sensor. Roda dentro da imagem do
adaptador, a partir da raiz do repositório (Git Bash):

    MSYS_NO_PATHCONV=1 docker compose run --rm --no-deps \
        -v "$(pwd -W)/docs/artigo/apoio:/exp" adapter-eucalyptus python /exp/experimento-pixel.py

Importar test_adapter roda o teste inteiro antes; as linhas que interessam começam por
"plantio", "pixel" e "resumo". O script também grava em /exp o plantio com pixel de 0,3 m
(plantio-sintetico-03.png) e os parâmetros dele (plantio-sintetico-03.json), para enviar
ao painel pelo caminho completo.
"""
import json
import re
import sys

import numpy as np

sys.path.insert(0, ".")  # main.py e test_adapter.py ficam na pasta de trabalho da imagem
import test_adapter as t  # noqa: E402

SEMENTES = (7, 11, 13, 17, 19)
AREA_HA = t.LADO_M**2 / 10_000

print(f"plantio sintético: {t.LADO_M:.0f} x {t.LADO_M:.0f} m, {len(t.viva)} covas, {t.reais} árvores vivas")
# O gerador do pacote só aceita pixel múltiplo de 0,1 m; 0,5 e 0,6 cercam o 0,57 da imagem real
for escala in (0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 1.0):
    diferencas, confiancas, origens = [], [], set()
    for semente in SEMENTES:
        png, params = t.captura(t.fino, escala, np.random.default_rng(semente))
        r = t.analyze({"areaHa": AREA_HA, "expectedTreesPerHa": 1667, **params}, png)
        valor = r["summary"]["value"]
        origem = "referência" if r["source"].startswith("densidade") else "contagem"
        origens.add(origem)
        detalhe = f"valor {valor}"
        if origem == "contagem":
            diferenca = abs(valor - t.reais) / t.reais * 100
            diferencas.append(diferenca)
            detalhe += f", diferença {diferenca:.1f}%"
        else:
            achado = re.search(r"confiança ([0-9,]+)", r["warnings"][0])
            if achado:
                confiancas.append(float(achado.group(1).replace(",", ".")))
                detalhe += f", confiança {achado.group(1)}"
        print(f"pixel {escala:.1f} m, semente {semente}: {origem}, {detalhe}")
        if escala == 0.3 and semente == SEMENTES[0]:
            with open("/exp/plantio-sintetico-03.png", "wb") as arquivo:
                arquivo.write(png)
            with open("/exp/plantio-sintetico-03.json", "w", encoding="utf-8") as arquivo:
                json.dump({"areaHa": AREA_HA, "expectedTreesPerHa": 1667, **params}, arquivo)
    faixa = f"diferença de {min(diferencas):.1f}% a {max(diferencas):.1f}%" if diferencas else ""
    conf = f"confiança de {min(confiancas):.2f} a {max(confiancas):.2f}" if confiancas else ""
    print(f"resumo {escala:.1f} m: {' e '.join(sorted(origens))}; {faixa}{'; ' if faixa and conf else ''}{conf}")

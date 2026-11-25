"""O mesmo plantio sintético do teste do adaptador, visto com vários tamanhos de pixel.

Roda dentro da imagem do adaptador, na pasta que tem main.py e test_adapter.py:
    docker compose run --rm --no-deps -v <esta pasta>:/exp adapter-eucalyptus python /exp/pixel.py
Importar test_adapter roda o teste inteiro antes; as linhas que interessam começam por "pixel".
"""
import sys

import numpy as np

sys.path.insert(0, ".")  # main.py e test_adapter.py ficam na pasta de trabalho da imagem
import test_adapter as t  # noqa: E402

print(f"plantio sintético: {t.LADO_M:.0f} x {t.LADO_M:.0f} m, {len(t.viva)} covas, {t.reais} árvores vivas")
# O gerador do pacote só aceita pixel múltiplo de 0,1 m; 0,5 e 0,6 cercam o 0,57 da imagem real
for escala in (0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 1.0):
    rng = np.random.default_rng(7)
    png, params = t.captura(t.fino, escala, rng)
    r = t.analyze({"areaHa": t.LADO_M**2 / 10_000, "expectedTreesPerHa": 1667, **params}, png)
    valor = r["summary"]["value"]
    erro = abs(valor - t.reais) / t.reais * 100
    origem = "referência" if r["source"].startswith("densidade") else "contagem"
    print(f"pixel {escala:.2f} m: {origem}, valor {valor}, diferença {erro:.1f}%, fonte: {r['source']}")
    if origem == "referência":
        print(f"   motivo: {r['warnings'][0]}")

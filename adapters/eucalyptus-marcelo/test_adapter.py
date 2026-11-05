"""Auto-verificação: python test_adapter.py (dentro da imagem ou com o pacote instalado)."""

import asyncio
import io
import json
import os
import tempfile
from pathlib import Path

os.environ.setdefault("MARCELO_CONTAGENS_CSV", "/nao/existe.csv")

from fastapi import UploadFile  # noqa: E402

import main  # noqa: E402


def analyze(params: dict) -> dict:
    up = UploadFile(filename="x.png", file=io.BytesIO(b"\x89PNG"))
    return asyncio.run(main.analyze(image=up, params=json.dumps(params)))


# Sem modelo nem anotações: densidade de plantio × área, com erro de referência
r = analyze({"areaHa": 10, "expectedTreesPerHa": 1500})
assert r["summary"]["value"] == 15000, r
assert r["summary"]["error"] == 3750, r
assert r["source"].startswith("densidade de plantio"), r

# Com anotações do Marcelo: mediana das parcelas plausíveis
with tempfile.NamedTemporaryFile("w", suffix=".csv", delete=False, encoding="utf-8") as f:
    f.write("parcela_id,talhao_id,area_m2,n_arvores,densidade_ha,plausivel\n")
    for d, ok in [(1400, True), (1500, True), (1600, True), (9000, False)]:
        f.write(f"P,T,2500,{d / 4:.0f},{d},{ok}\n")
main.CONTAGENS_CSV = Path(f.name)
r = analyze({"areaHa": 10})
assert r["summary"]["value"] == 15000, r
assert r["source"].startswith("parcelas anotadas (n=3)"), r

# Área obrigatória
try:
    analyze({})
    raise AssertionError("deveria recusar sem areaHa")
except Exception as e:  # noqa: BLE001
    assert getattr(e, "status_code", None) == 422, e

print("ok: adaptador do Marcelo")

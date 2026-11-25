"""O serviço de imagens tem nível de aproximação acima de 18 no ponto da região de demonstração?"""
import hashlib
import math
import urllib.request

LAT, LNG = -17.794, -42.873
URL = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"

for z in (17, 18, 19, 20, 21):
    n = 2**z
    x = int((LNG + 180) / 360 * n)
    lat = math.radians(LAT)
    y = int((1 - math.log(math.tan(lat) + 1 / math.cos(lat)) / math.pi) / 2 * n)
    m_px = 40075016.686 * math.cos(lat) / (256 * n)
    try:
        req = urllib.request.Request(URL.format(z=z, x=x, y=y), headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=20) as r:
            dados = r.read()
            print(f"nível {z}: {m_px:.2f} m/px, HTTP {r.status}, {len(dados)} bytes, {r.headers.get('Content-Type')}, md5 {hashlib.md5(dados).hexdigest()[:10]}")
    except Exception as erro:  # noqa: BLE001
        print(f"nível {z}: {m_px:.2f} m/px, falhou: {erro}")

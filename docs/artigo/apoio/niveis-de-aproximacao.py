"""O serviço de imagens tem nível de aproximação acima de 18 no centro do Talhão 12, o da Figura 4?

Arquivos iguais em níveis diferentes (mesmo tamanho e mesmo md5) são o ladrilho que o serviço
entrega quando não tem imagem naquele nível.
"""
import hashlib
import math
import urllib.request

LAT, LNG = -17.785, -42.835  # centro do Talhão 12 das áreas de demonstração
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

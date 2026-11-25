"""Checagem fora da plataforma: o que o algoritmo de volume marca como lâmina num contorno largo.

`contorno-largo.png` é o recorte do mosaico (nível 18, 0,5686 m por pixel) do retângulo que inclui
o reservatório real e o talude gramado em volta, o mesmo "contorno largo" de
leitura-real-reservatorio.py. O roteiro chama o cálculo do colega direto, sem o adaptador, nos três
perfis de cor da tela dele, e grava a imagem com a máscara de cada perfil.

Uso, da pasta docs/artigo/apoio, com a imagem do adaptador construída (docker compose build adapter-pool):
    MSYS_NO_PATHCONV=1 docker run --rm -e PYTHONPATH=/app -v "$(pwd -W):/s" tcc-adapter-pool \
        python /s/contorno-largo-perfis.py /s/contorno-largo.png 0.5686
"""

import sys

import cv2

import reservoir_cv

# Matiz mínima e máxima, saturação mínima e brilho mínimo de cada perfil, como em app.py do colega
PERFIS = {"verde": (30, 100, 30, 20), "escura": (0, 179, 0, 15), "barrosa": (5, 38, 20, 170)}
rgb = cv2.cvtColor(cv2.imread(sys.argv[1]), cv2.COLOR_BGR2RGB)
mpp = float(sys.argv[2])
altura, largura = rgb.shape[:2]
borda_m2 = altura * largura * mpp**2
print(f"imagem de {largura} x {altura} px; borda = o retângulo inteiro = {borda_m2:.0f} m²")
for nome, hsv in PERFIS.items():
    r = reservoir_cv.analyze(rgb, mpp, borda_m2, 3.5, 1.0, hsv, roi_mask=None, blur_size=5, water_profile=nome)
    lamina = "nenhuma" if r.water_area_m2 is None else f"{r.water_area_m2:.0f} m² ({r.water_area_m2 / borda_m2:.0%} do retângulo)"
    print(f"perfil {nome}: lâmina {lamina}; volume {r.volume_m3}; avisos {r.warnings}")
    cv2.imwrite(f"/s/contorno-largo-{nome}.png", cv2.cvtColor(reservoir_cv.overlay(rgb, r.water_mask, r), cv2.COLOR_RGB2BGR))

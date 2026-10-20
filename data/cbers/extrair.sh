#!/bin/sh
# Recorta a região da fazenda (norte de Itamarandiba, MG) de uma cena CBERS-4A WPM L4
# direto do catálogo aberto do INPE (STAC do Brazil Data Cube), sem baixar a cena inteira,
# faz a fusão pancromática (cor de 8 m + nitidez de 2 m) e gera tiles XYZ para o mapa.
#
# Uso (na raiz do repositório, com Docker):
#   MSYS_NO_PATHCONV=1 docker run --rm -v "$PWD/data/cbers:/work" -w /work \
#     ghcr.io/osgeo/gdal:ubuntu-small-latest sh extrair.sh
#
# Resultado: tiles/{z}/{x}/{y}.png, servidos pela API em /api/cbers-tiles/{z}/{x}/{y}.png
set -eu

CENA="CBERS_4A_WPM_20260622_200_135_L4"
BASE="https://data.inpe.br/bdc/data/CB4A-WPM-L4-DN/2026_06/CBERS_4A_WPM_RAW_2026_06_22.12_38_04_ETC2/200_135_0/4_BC_UTM_WGS84"
# Janela em graus: oeste, norte, leste, sul
ULX=-42.89; ULY=-17.760; LRX=-42.79; LRY=-17.825

export GDAL_HTTP_MULTIRANGE=YES GDAL_HTTP_MERGE_CONSECUTIVE_RANGES=YES CPL_VSIL_CURL_CHUNK_SIZE=10485760

for b in 0 1 2 3; do
  if [ ! -f "band$b.tif" ]; then
    echo "== recortando BAND$b"
    gdal_translate -q -projwin_srs EPSG:4326 -projwin $ULX $ULY $LRX $LRY \
      "/vsicurl/$BASE/${CENA}_BAND$b.tif" "band$b.tif"
  fi
done

# WPM: BAND0 = pancromática 2 m; BAND1 azul, BAND2 verde, BAND3 vermelho (8 m)
echo "== fusão pancromática"
gdal_pansharpen.py -q band0.tif band3.tif band2.tif band1.tif -r cubic pansharp.tif

# Int16 (DN 10 bits) -> 8 bits. Em DN bruto o azul carrega muita radiancia atmosferica (nevoa):
# por isso o ganho do azul e bem menor. Valores escolhidos visualmente para esta cena (vegetacao
# verde, solo exposto alaranjado); outra cena pode pedir ajuste.
echo "== 8 bits"
gdal_translate -q -ot Byte -scale_1 40 230 -scale_2 60 260 -scale_3 95 520   -exponent_1 0.9 -exponent_2 0.9 -exponent_3 0.9 pansharp.tif rgb8.tif

echo "== tiles XYZ (zoom 12 a 17)"
rm -rf tiles
gdal2tiles.py -q --xyz -z 12-17 -w none --processes 2 rgb8.tif tiles

echo "== pronto: $(find tiles -name '*.png' | wc -l) tiles"

import * as L from "leaflet";

const ESRI_TILES = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
const ESRI_ATTRIBUTION = "Imagens © Esri, Maxar, Earthstar Geographics";

// Recorte da cena CBERS-4A WPM de 22/06/2026 gerado por data/cbers/extrair.sh e servido pela API.
// Fora desses limites não há tile; a Esri fica por baixo para o mapa não ficar vazio.
const CBERS_TILES = "/api/cbers-tiles/{z}/{x}/{y}.png";
const CBERS_ATTRIBUTION = "CBERS-4A/WPM 22/06/2026 © INPE";
export const CBERS_BOUNDS = L.latLngBounds([-17.825, -42.89], [-17.76, -42.79]);

export function createBaseLayers(): Readonly<Record<string, L.Layer>> {
  const esri = () => L.tileLayer(ESRI_TILES, { attribution: ESRI_ATTRIBUTION, maxZoom: 19 });
  const cbers = L.tileLayer(CBERS_TILES, {
    attribution: CBERS_ATTRIBUTION,
    minZoom: 12,
    maxNativeZoom: 17,
    maxZoom: 19,
    bounds: CBERS_BOUNDS,
  });
  return {
    "Satélite (Esri)": esri(),
    "CBERS-4A 22/06/2026 (INPE)": L.layerGroup([esri(), cbers]),
  };
}

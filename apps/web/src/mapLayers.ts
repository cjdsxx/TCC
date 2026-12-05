import * as L from "leaflet";

import type { PlotKind } from "./kinds";

// Mesmos tons de --series-eucalyptus e --series-pool, um passo mais claros para contrastar com o satélite
export const KIND_STROKE: Readonly<Record<PlotKind, string>> = { eucalyptus: "#3ddc97", reservoir: "#4cc9f0" };
// Atenção e crítico sobrepõem a cor do tipo: o mapa mostra onde agir (legenda em MapLegend)
export const STATUS_STROKE: Readonly<Record<"warn" | "bad", string>> = { warn: "#ffb703", bad: "#ff5a5a" };

// Fundo de mapa aberto. O mosaico da Esri saiu: os termos dele pedem conta ArcGIS até para exibir.
const OSM_TILES = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const OSM_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">colaboradores do OpenStreetMap</a>';

// Recorte da cena CBERS-4A WPM de 22/06/2026 gerado por data/cbers/extrair.sh e servido pela API.
// Fora desses limites não há tile; o OpenStreetMap fica por baixo para o mapa não ficar vazio.
const CBERS_TILES = "/api/cbers-tiles/{z}/{x}/{y}.png";
const CBERS_ATTRIBUTION = "CBERS-4A/WPM 22/06/2026 © INPE";
export const CBERS_BOUNDS = L.latLngBounds([-17.825, -42.89], [-17.76, -42.79]);

export function createBaseLayers(): Readonly<Record<string, L.Layer>> {
  const osm = () => L.tileLayer(OSM_TILES, { attribution: OSM_ATTRIBUTION, maxZoom: 19 });
  const cbers = L.tileLayer(CBERS_TILES, {
    attribution: CBERS_ATTRIBUTION,
    minZoom: 12,
    maxNativeZoom: 17,
    maxZoom: 19,
    bounds: CBERS_BOUNDS,
  });
  return {
    "CBERS-4A 22/06/2026 (INPE)": L.layerGroup([osm(), cbers]),
    "Mapa (OpenStreetMap)": osm(),
  };
}

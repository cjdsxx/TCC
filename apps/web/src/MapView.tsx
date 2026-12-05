import { useEffect, useRef, useState } from "react";
import * as L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { FeatureCollection, Polygon } from "geojson";

import type { Plot } from "./api";
import type { PlotStatus } from "./dashboard/summary";
import { DrawPlotForm } from "./DrawPlotForm";
import type { PlotKind } from "./kinds";
import { createBaseLayers, KIND_STROKE, STATUS_STROKE } from "./mapLayers";
import { MapLegend } from "./MapLegend";
import type { MapOverlay } from "./overlay";

const INITIAL_CENTER: L.LatLngTuple = [-17.79, -42.84]; // Norte de Itamarandiba, MG
const SELECTED_STROKE = "#ffffff";
const INITIAL_ZOOM = 13;

interface MapViewProps {
  readonly plots: readonly Plot[];
  readonly selectedId: string | null;
  readonly onSelect: (id: string) => void;
  readonly onCreate: (input: { name: string; kind: PlotKind; geometry: Polygon }) => void;
  readonly isCreating: boolean;
  /** PNG das detecções posicionado pelo retângulo da área; null esconde. */
  readonly overlay: MapOverlay | null;
  /** Status por área; ausente enquanto os indicadores carregam (fica a cor do tipo). */
  readonly statusById: ReadonlyMap<string, PlotStatus>;
}

export function MapView({ plots, selectedId, onSelect, onCreate, isCreating, overlay, statusById }: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const plotsLayerRef = useRef<L.GeoJSON | null>(null);
  const draftLayerRef = useRef<L.LayerGroup | null>(null);
  const overlayRef = useRef<L.ImageOverlay | null>(null);
  const verticesRef = useRef<L.LatLng[] | null>(null);
  const fittedIdRef = useRef<string | null | undefined>(undefined);
  const [vertices, setVertices] = useState<L.LatLng[] | null>(null);

  verticesRef.current = vertices;

  // Leaflet é imperativo: criar o mapa uma vez é o uso legítimo de useEffect
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current).setView(INITIAL_CENTER, INITIAL_ZOOM);
    const baseLayers = createBaseLayers();
    Object.values(baseLayers)[0]?.addTo(map);
    L.control.layers(baseLayers, undefined, { position: "bottomleft" }).addTo(map);
    // Entre tilePane (200) e overlayPane (400): acima do satélite, abaixo dos polígonos
    map.createPane("detections").style.zIndex = "350";
    draftLayerRef.current = L.layerGroup().addTo(map);
    map.on("click", (event: L.LeafletMouseEvent) => {
      if (!verticesRef.current) return;
      setVertices([...verticesRef.current, event.latlng]);
    });
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      fittedIdRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    plotsLayerRef.current?.remove();
    const kindById = new Map(plots.map((p) => [p.id, p.kind] as const));
    const strokeOf = (id: string): string => {
      const status = statusById.get(id);
      return status === "warn" || status === "bad" ? STATUS_STROKE[status] : KIND_STROKE[kindById.get(id) ?? "eucalyptus"];
    };
    const collection: FeatureCollection<Polygon, { id: string; name: string }> = {
      type: "FeatureCollection",
      features: plots.map((p) => ({ type: "Feature", id: p.id, properties: { id: p.id, name: p.name }, geometry: p.geometry })),
    };
    const layer = L.geoJSON(collection, {
        // Selecionada: contorno branco grosso e preenchimento mais forte, a cor do status fica no preenchimento
        style: (feature) => {
          const id = String(feature?.properties.id);
          const isSelected = id === selectedId;
          return { color: isSelected ? SELECTED_STROKE : strokeOf(id), fillColor: strokeOf(id), weight: isSelected ? 4 : 2, fillOpacity: isSelected ? 0.35 : 0.15 };
        },
        onEachFeature: (feature, featureLayer) => {
          featureLayer.bindTooltip(String(feature.properties.name));
          featureLayer.on("click", () => onSelect(String(feature.properties.id)));
        },
    }).addTo(map);
    plotsLayerRef.current = layer;

    // Enquadra o talhão só quando a seleção muda, não a cada refetch da lista
    if (selectedId && fittedIdRef.current !== selectedId) {
      const selected = plots.find((p) => p.id === selectedId);
      if (selected) map.fitBounds(L.geoJSON(selected.geometry).getBounds(), { padding: [40, 40], maxZoom: 17 });
    } else if (!selectedId && fittedIdRef.current === undefined && plots.length > 0) {
      // Primeira carga sem seleção: mostra todos os talhões em vez do centro fixo
      map.fitBounds(layer.getBounds(), { padding: [40, 40], maxZoom: 15 });
    }
    fittedIdRef.current = selectedId;
  }, [plots, selectedId, onSelect, statusById]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    overlayRef.current?.remove();
    overlayRef.current = null;
    if (!overlay) return;
    const { west, south, east, north } = overlay.bbox;
    const bounds = L.latLngBounds([[south, west], [north, east]]);
    overlayRef.current = L.imageOverlay(overlay.url, bounds, { opacity: 0.85, pane: "detections" }).addTo(map);
  }, [overlay]);

  useEffect(() => {
    const draft = draftLayerRef.current;
    if (!draft) return;
    draft.clearLayers();
    if (!vertices) return;
    vertices.forEach((v) => L.circleMarker(v, { radius: 4, color: "#ffd60a" }).addTo(draft));
    if (vertices.length >= 2) L.polyline(vertices, { color: "#ffd60a", dashArray: "4 4" }).addTo(draft);
  }, [vertices]);

  const handleSave = ({ name, kind }: { name: string; kind: PlotKind }) => {
    if (!vertices || vertices.length < 3) return;
    onCreate({ name, kind, geometry: { type: "Polygon", coordinates: [vertices.map((v) => [v.lng, v.lat])] } });
    setVertices(null);
  };

  return (
    <div className="map-wrapper">
      <div ref={containerRef} className="map" role="application" aria-label="Mapa das áreas" />
      <MapLegend />
      {vertices === null && (
        <div className="map-controls">
          <button type="button" className="btn btn--primary" onClick={() => setVertices([])}>
            Desenhar área
          </button>
        </div>
      )}
      {vertices !== null && <DrawPlotForm vertexCount={vertices.length} isCreating={isCreating} onSave={handleSave} onCancel={() => setVertices(null)} />}
    </div>
  );
}

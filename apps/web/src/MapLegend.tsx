import { KIND_STROKE, STATUS_STROKE } from "./mapLayers";

/** Legenda pequena sobre o mapa: cor do polígono = tipo da área, ou status quando há alerta. */
const ITEMS = [
  { label: "Eucalipto", color: KIND_STROKE.eucalyptus },
  { label: "Reservatório", color: KIND_STROKE.reservoir },
  { label: "Atenção", color: STATUS_STROKE.warn },
  { label: "Crítico", color: STATUS_STROKE.bad },
] as const;

export function MapLegend() {
  return (
    <ul className="map-legend" aria-label="Legenda do mapa">
      {ITEMS.map((item) => (
        <li key={item.label}>
          <span className="map-legend-swatch" style={{ borderColor: item.color, background: `${item.color}33` }} aria-hidden="true" />
          {item.label}
        </li>
      ))}
    </ul>
  );
}

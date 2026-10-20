import type { Plot } from "./api";
import { fmtNumber } from "./format";
import { KIND_LABEL } from "./kinds";

interface PlotChipsProps {
  readonly plots: readonly Plot[];
  readonly selectedId: string | null;
  readonly onToggle: (id: string) => void;
}

export function PlotChips({ plots, selectedId, onToggle }: PlotChipsProps) {
  if (plots.length === 0) return null;
  return (
    <ul className="plot-chips" aria-label="Áreas cadastradas">
      {plots.map((p) => (
        <li key={p.id} data-kind={p.kind}>
          <button type="button" className="chip" aria-pressed={p.id === selectedId} aria-label={`${p.name}, ${KIND_LABEL[p.kind]}, ${fmtNumber(p.areaHa)} ha`} onClick={() => onToggle(p.id)}>
            <span className="type-dot" aria-hidden="true" />
            {p.name}
            <span className="muted">{fmtNumber(p.areaHa)} ha</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

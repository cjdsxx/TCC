import type { Indicator } from "../api";
import { BigNumber } from "./BigNumber";

interface IndicatorGridProps {
  readonly indicators: readonly Indicator[];
  /** Indicadores já mostrados em outro bloco da página. */
  readonly exclude?: ReadonlySet<string>;
}

/** Grade de cards grandes: valor, status com texto e a frase de interpretação. */
export function IndicatorGrid({ indicators, exclude }: IndicatorGridProps) {
  const shown = indicators.filter((i) => !exclude?.has(i.key));
  if (shown.length === 0) return null;
  return (
    <div className="indicators">
      {shown.map((ind) => (
        <BigNumber key={ind.key} size="card" label={ind.label} value={ind.value} unit={ind.unit} status={ind.status === "info" ? null : ind.status} note={ind.hint} />
      ))}
    </div>
  );
}

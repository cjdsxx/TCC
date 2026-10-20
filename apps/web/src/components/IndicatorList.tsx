import type { Indicator } from "../api";
import { fmtValue } from "../format";
import { StatusBadge } from "./StatusBadge";

export function IndicatorList({ indicators }: { readonly indicators: readonly Indicator[] }) {
  if (indicators.length === 0) return null;
  return (
    <div className="indicators">
      {indicators.map((ind) => (
        <div key={ind.key} className="indicator">
          <span className="indicator-label">{ind.label}</span>
          <span className="indicator-value">{fmtValue(ind.value, ind.unit)}</span>
          <StatusBadge kind="indicator" status={ind.status} />
          <span className="indicator-hint">{ind.hint}</span>
        </div>
      ))}
    </div>
  );
}

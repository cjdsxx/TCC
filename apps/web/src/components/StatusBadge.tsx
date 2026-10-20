import type { AnalysisStatus, IndicatorStatus } from "../api";
import { INDICATOR_STATUS_LABEL, STATUS_LABEL } from "../format";

type BadgeProps =
  | { readonly kind: "indicator"; readonly status: IndicatorStatus }
  | { readonly kind: "analysis"; readonly status: AnalysisStatus };

export function StatusBadge(props: BadgeProps) {
  const label = props.kind === "indicator" ? INDICATOR_STATUS_LABEL[props.status] : STATUS_LABEL[props.status];
  const ariaLabel = props.kind === "analysis" ? `Status: ${label}` : undefined;
  return (
    <span className={`badge badge--${props.status}`} aria-label={ariaLabel}>
      {label}
    </span>
  );
}

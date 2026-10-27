import type { Comparison, IndicatorStatus } from "./api";
import { BigNumber } from "./components/BigNumber";
import { fmtMonth, fmtMonthShort } from "./months";

interface MonthComparisonProps {
  readonly comparison: Comparison | null;
  readonly unit: string;
  readonly status: IndicatorStatus | null;
}

/** "Este mês vs mês anterior": dois números grandes lado a lado, Δ absoluto e em %, status. */
export function MonthComparison({ comparison, unit, status }: MonthComparisonProps) {
  if (comparison === null) return null;
  const { current, previous, delta, deltaPct } = comparison;

  return (
    <section className="compare" aria-label="Este mês vs mês anterior">
      <h4 className="compare-title">Este mês vs mês anterior</h4>
      <div className="compare-row">
        {previous ? (
          <>
            <BigNumber size="tile" label={fmtMonth(previous.month)} value={previous.value} unit={unit} />
            <span className="compare-arrow" aria-hidden="true">
              →
            </span>
          </>
        ) : null}
        <BigNumber
          size="hero"
          label={fmtMonth(current.month)}
          value={current.value}
          unit={unit}
          delta={previous && delta !== null ? { value: delta, unit, pct: deltaPct, vsMonth: fmtMonthShort(previous.month) } : null}
          status={status}
        />
      </div>
      {!previous && <p className="muted small">Primeira leitura: a comparação aparece a partir do próximo mês.</p>}
    </section>
  );
}

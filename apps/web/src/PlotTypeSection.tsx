import type { TypeInsights } from "./api";
import { IndicatorGrid } from "./components/IndicatorGrid";
import { fmtDate, fmtMetric, typeLabel } from "./format";
import { MonthlySection } from "./MonthlySection";

interface PlotTypeSectionProps {
  readonly name: string;
  readonly type: string;
  readonly insights: TypeInsights;
}

/** Madeira fica no destaque; a variação mensal fica no bloco de comparação. */
const SHOWN_ELSEWHERE: ReadonlySet<string> = new Set(["woodVolumeM3", "woodVolumePerHa", "treeChangePct"]);

export function PlotTypeSection({ name, type, insights }: PlotTypeSectionProps) {
  const { latest, indicators } = insights;
  const wood = indicators.find((i) => i.key === "woodVolumeM3");
  const woodPerHa = indicators.find((i) => i.key === "woodVolumePerHa");
  const change = indicators.find((i) => i.key === "treeChangePct");

  return (
    <section className="type-section" data-type={type} aria-label={typeLabel(type)}>
      {wood && (
        <div className="highlight" role="group" aria-label={wood.label}>
          <span className="highlight-label">{wood.label}</span>
          <span className="highlight-value">{fmtMetric(wood.value, wood.unit)}</span>
          {woodPerHa && <span className="highlight-note">{fmtMetric(woodPerHa.value, woodPerHa.unit)}</span>}
          <p className="highlight-hint">{wood.hint}</p>
        </div>
      )}

      <div className="type-section-head">
        <h3>
          <span className="type-dot" aria-hidden="true" />
          Árvores contadas
        </h3>
        {latest && <span className="muted small">última leitura em {fmtDate(latest.at)}</span>}
      </div>

      <MonthlySection
        name={name}
        insights={insights}
        unit="árvores"
        status={change?.status ?? null}
        caption="Árvores contadas por mês, com projeção dos próximos 3 meses"
        labels={{ up: "Mais árvores", down: "Menos árvores" }}
        fromZero={false}
      />
      {change && <p className="muted small">{change.hint}</p>}

      <IndicatorGrid indicators={indicators} exclude={SHOWN_ELSEWHERE} />
    </section>
  );
}

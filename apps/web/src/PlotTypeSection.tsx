import type { TypeInsights } from "./api";
import { IndicatorList } from "./components/IndicatorList";
import { SeriesChart } from "./components/SeriesChart";
import { fmtDate, fmtValue, projectionSentence, typeLabel } from "./format";

interface PlotTypeSectionProps {
  readonly type: string;
  readonly insights: TypeInsights;
}

const WOOD_KEYS: ReadonlySet<string> = new Set(["woodVolumeM3", "woodVolumePerHa"]);

export function PlotTypeSection({ type, insights }: PlotTypeSectionProps) {
  const { latest, indicators } = insights;
  const wood = indicators.find((i) => i.key === "woodVolumeM3");
  const woodPerHa = indicators.find((i) => i.key === "woodVolumePerHa");

  return (
    <section className="type-section" data-type={type} aria-label={typeLabel(type)}>
      {wood && (
        <div className="highlight" role="group" aria-label={wood.label}>
          <span className="highlight-label">{wood.label}</span>
          <span className="highlight-value">{fmtValue(wood.value, wood.unit)}</span>
          {woodPerHa && <span className="highlight-note">{fmtValue(woodPerHa.value, woodPerHa.unit)}</span>}
          <p className="highlight-hint">{wood.hint}</p>
        </div>
      )}

      <div className="type-section-head">
        <h3>
          <span className="type-dot" aria-hidden="true" />
          {typeLabel(type)}
        </h3>
        {latest && <span className="muted small">última análise em {fmtDate(latest.at)}</span>}
        {latest && <span className="type-latest">{fmtValue(latest.value, latest.unit)}</span>}
      </div>

      <p className="projection">{projectionSentence(insights)}</p>

      {insights.series.length > 0 && <SeriesChart type={type} insights={insights} />}

      <IndicatorList indicators={indicators.filter((i) => !WOOD_KEYS.has(i.key))} />
    </section>
  );
}

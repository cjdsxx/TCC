import type { IndicatorStatus, TypeInsights } from "./api";
import { MonthlyChart } from "./components/MonthlyChart";
import type { Threshold } from "./components/MonthlyTooltip";
import type { RainMonth } from "./forecast";
import { MonthComparison } from "./MonthComparison";
import { MonthlyTable, type ChangeLabels } from "./MonthlyTable";

interface MonthlySectionProps {
  readonly name: string;
  readonly insights: TypeInsights;
  readonly unit: string;
  readonly status: IndicatorStatus | null;
  readonly caption: string;
  readonly labels: ChangeLabels;
  readonly thresholds?: readonly Threshold[];
  readonly rain?: readonly RainMonth[] | null;
  /** Eixo Y a partir de zero (volume) ou ajustado à faixa medida (contagem, para a variação aparecer). */
  readonly fromZero: boolean;
}

/** Comparação mês a mês, gráfico mensal com projeção e tabela de leituras. */
export function MonthlySection({ name, insights, unit, status, caption, labels, thresholds, rain, fromZero }: MonthlySectionProps) {
  const monthly = insights.monthly;
  if (!monthly) return <p className="notice">O servidor ainda não publica o histórico mensal desta área.</p>;
  const series = [{ id: "area", name, points: monthly.map((p) => ({ month: p.month, value: p.value })), forecast: insights.forecast ?? [] }];

  return (
    <>
      <MonthComparison comparison={insights.comparison ?? null} unit={unit} status={status} />
      <figure className="chart-figure">
        <figcaption>{caption}</figcaption>
        <MonthlyChart series={series} unit={unit} domain={fromZero ? [0, "auto"] : undefined} thresholds={thresholds} rain={rain} />
      </figure>
      <MonthlyTable monthly={monthly} unit={unit} labels={labels} />
    </>
  );
}

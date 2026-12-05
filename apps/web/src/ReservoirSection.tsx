import { useQuery } from "@tanstack/react-query";

import type { TypeInsights } from "./api";
import { IndicatorGrid } from "./components/IndicatorGrid";
import { buildRainForecast, sumRainByMonth } from "./forecast";
import { fmtDate, fmtNumber, fmtSigned } from "./format";
import { MonthlySection } from "./MonthlySection";
import { weatherQuery } from "./queries";
import { RainForecast } from "./RainForecast";

interface ReservoirSectionProps {
  readonly plotId: string;
  readonly name: string;
  readonly capacityM3: number | null;
  readonly insights: TypeInsights;
}

/** Variação mensal já está no bloco de comparação. */
const SHOWN_ELSEWHERE: ReadonlySet<string> = new Set(["levelChangePct"]);

/** A faixa dos meses até esvaziar, e não uma data: na avaliação, a data errou por meses. */
function emptyingRange(months: number): string {
  if (months < 1) return "menos de 1 mês";
  return months < 3 ? "1 a 3 meses" : "mais de 3 meses";
}

function emptyingSentence({ series, indicators, trend }: TypeInsights): string {
  if (series.length < 2) return "Faça uma segunda leitura para ver a tendência de esvaziamento.";
  const months = indicators.find((i) => i.key === "monthsToEmpty");
  if (months) return `No ritmo atual, o reservatório pode esvaziar em ${emptyingRange(months.value)}.`;
  if (trend && trend.perDay >= 0) return `O volume está estável ou subindo (${fmtSigned(trend.perDay, "m³")} por dia): sem previsão de esvaziamento.`;
  return "Sem previsão de esvaziamento calculada.";
}

export function ReservoirSection({ plotId, name, capacityM3, insights }: ReservoirSectionProps) {
  const weather = useQuery(weatherQuery(plotId));
  const { latest, indicators } = insights;
  const level = indicators.find((i) => i.key === "fillPct");
  // Limiares do indicador de nível (50% atenção, 25% crítico) convertidos para m³ da capacidade
  const thresholds = capacityM3 === null ? [] : [{ value: capacityM3 * 0.5, label: "50% da capacidade" }, { value: capacityM3 * 0.25, label: "25%" }];

  return (
    <section className="type-section" data-type="pool_capacity" aria-label="Reservatório">
      <div className="type-section-head">
        <h3>
          <span className="type-dot" aria-hidden="true" />
          Água no reservatório
        </h3>
        {latest && <span className="muted small">última leitura em {fmtDate(latest.at)}</span>}
      </div>

      <MonthlySection
        name={name}
        insights={insights}
        unit="m³"
        status={level?.status ?? null}
        caption="Volume de água por mês, com projeção dos próximos 3 meses"
        labels={{ up: "Recarga", down: "Queda" }}
        thresholds={thresholds}
        rain={weather.data ? sumRainByMonth(weather.data.daily) : null}
        fromZero
      />

      <ul className="insight-sentences">
        <li>{emptyingSentence(insights)}</li>
        {weather.data && <li>Nos últimos 30 dias, o modelo meteorológico estima {fmtNumber(weather.data.past30Mm)} mm de chuva na região.</li>}
      </ul>
      {weather.isPending && <p className="muted small">Carregando a chuva da região...</p>}
      {weather.isError && (
        <p className="notice" role="status">
          Sem dados de chuva: verifique a conexão. O volume e a projeção continuam disponíveis.
        </p>
      )}
      {weather.data && <RainForecast forecast={buildRainForecast(weather.data)} />}

      <IndicatorGrid indicators={indicators} exclude={SHOWN_ELSEWHERE} />
    </section>
  );
}

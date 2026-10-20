import { useQuery } from "@tanstack/react-query";

import type { PlotWeather, TypeInsights } from "./api";
import { IndicatorList } from "./components/IndicatorList";
import { ReservoirCharts } from "./components/ReservoirCharts";
import { fmtDate, fmtNumber, fmtSigned, fmtValue } from "./format";
import { weatherQuery } from "./queries";
import { RechargeList } from "./RechargeList";

interface ReservoirSectionProps {
  readonly plotId: string;
  readonly insights: TypeInsights;
}

function emptyingSentence({ series, projection, trend }: TypeInsights): string {
  if (series.length < 2) return "Faça uma segunda análise para ver a tendência de esvaziamento.";
  if (projection?.reachesAt) return `No ritmo atual de consumo, o reservatório esvazia por volta de ${fmtDate(projection.reachesAt)}.`;
  if (trend && trend.perDay >= 0) return `O volume está estável ou subindo (${fmtSigned(trend.perDay, "m³")} por dia): sem previsão de esvaziamento.`;
  return "Sem previsão de esvaziamento calculada.";
}

function rainSentences(weather: PlotWeather): string[] {
  const forecast =
    weather.expectedGainNext7M3 !== null && weather.expectedGainNext7M3 > 0
      ? `Previsão de ${fmtNumber(weather.next7Mm)} mm nos próximos 7 dias, o que deve repor cerca de ${fmtNumber(Math.round(weather.expectedGainNext7M3))} m³.`
      : `Previsão de ${fmtNumber(weather.next7Mm)} mm nos próximos 7 dias.`;
  return [`Nos últimos 30 dias choveu ${fmtNumber(weather.past30Mm)} mm.`, forecast];
}

export function ReservoirSection({ plotId, insights }: ReservoirSectionProps) {
  const weather = useQuery(weatherQuery(plotId));
  const { latest } = insights;
  // Com chuva, as recargas vêm cruzadas com os mm do intervalo; sem ela, só os m³ ganhos
  const events = weather.data?.events ?? insights.events ?? [];

  return (
    <section className="type-section" data-type="pool_capacity" aria-label="Reservatório">
      <div className="type-section-head">
        <h3>
          <span className="type-dot" aria-hidden="true" />
          Água no reservatório
        </h3>
        {latest && <span className="muted small">última análise em {fmtDate(latest.at)}</span>}
        {latest && <span className="type-latest">{fmtValue(latest.value, latest.unit)}</span>}
      </div>

      <ul className="insight-sentences">
        <li>{emptyingSentence(insights)}</li>
        {weather.data && rainSentences(weather.data).map((s) => <li key={s}>{s}</li>)}
      </ul>
      {weather.isPending && <p className="muted small">Carregando a chuva da região...</p>}
      {weather.isError && (
        <p className="notice" role="status">
          Sem dados de chuva: verifique a conexão. O volume e as recargas continuam disponíveis.
        </p>
      )}

      <ReservoirCharts series={insights.series} rain={weather.data?.daily ?? null} />
      <RechargeList events={events} />
      <IndicatorList indicators={insights.indicators} />
    </section>
  );
}

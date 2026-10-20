import type { PlotWeather, TypeInsights } from "./api";

const MS_PER_DAY = 86_400_000;

export interface ForecastDay {
  readonly date: string;
  readonly mm: number;
  /** null quando ainda não há recarga com chuva para calibrar m³ por mm. */
  readonly gainM3: number | null;
}

export interface RainForecast {
  readonly days: readonly ForecastDay[];
  readonly totalMm: number;
  readonly totalGainM3: number | null;
  readonly m3PerMm: number | null;
  /** Data de esvaziamento no ritmo atual, sem contar a chuva. */
  readonly emptiesAt: string | null;
  /** Data de esvaziamento adiada pela chuva prevista; null se não há projeção ou ganho. */
  readonly emptiesAtWithRain: string | null;
  readonly extraDays: number | null;
}

/** Cruza a previsão diária com a taxa m³/mm e a tendência de consumo. Função pura. */
export function buildRainForecast(weather: PlotWeather, insights: TypeInsights): RainForecast {
  const days = weather.daily
    .filter((d) => d.forecast)
    .map((d) => ({ date: d.date, mm: d.precipitationMm, gainM3: weather.m3PerMm === null ? null : d.precipitationMm * weather.m3PerMm }));
  const totalMm = days.reduce((sum, d) => sum + d.mm, 0);
  const totalGainM3 = weather.m3PerMm === null ? null : totalMm * weather.m3PerMm;

  const emptiesAt = insights.projection?.reachesAt ?? null;
  const perDay = insights.trend?.perDay ?? 0;
  const canExtend = emptiesAt !== null && perDay < 0 && totalGainM3 !== null && totalGainM3 > 0;
  const extraDays = canExtend ? totalGainM3 / -perDay : null;
  const emptiesAtWithRain = extraDays !== null && emptiesAt !== null ? new Date(new Date(emptiesAt).getTime() + extraDays * MS_PER_DAY).toISOString() : null;

  return { days, totalMm, totalGainM3, m3PerMm: weather.m3PerMm, emptiesAt, emptiesAtWithRain, extraDays };
}

import type { PlotWeather, RainDay, TypeInsights } from "./api";
import { monthOf } from "./months";

const MS_PER_DAY = 86_400_000;

export interface RainMonth {
  readonly month: string;
  readonly mm: number;
}

/** Chuva medida somada por mês (a previsão fica de fora). Meses em ordem crescente. */
export function sumRainByMonth(daily: readonly RainDay[]): RainMonth[] {
  const byMonth = new Map<string, number>();
  for (const day of daily) {
    if (day.forecast) continue;
    const month = monthOf(day.date);
    byMonth.set(month, (byMonth.get(month) ?? 0) + day.precipitationMm);
  }
  return [...byMonth].sort(([a], [b]) => a.localeCompare(b)).map(([month, mm]) => ({ month, mm }));
}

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

/** Cruza a previsão diária com a taxa m³/mm e o ritmo atual do reservatório. Função pura. */
export function buildRainForecast(weather: PlotWeather, insights: TypeInsights): RainForecast {
  const days = weather.daily
    .filter((d) => d.forecast)
    .map((d) => ({ date: d.date, mm: d.precipitationMm, gainM3: weather.m3PerMm === null ? null : d.precipitationMm * weather.m3PerMm }));
  const totalMm = days.reduce((sum, d) => sum + d.mm, 0);
  // O total vem do servidor, para a seção da área e a tabela do resumo mostrarem o mesmo número
  const totalGainM3 = weather.expectedGainNext7M3;

  const emptiesAt = insights.projection?.reachesAt ?? null;
  const perDay = insights.trend?.perDay ?? 0;
  const canExtend = emptiesAt !== null && perDay < 0 && totalGainM3 !== null && totalGainM3 > 0;
  // Dias inteiros: a frase diz "ganha N dias e passa para D", e D precisa estar N dias depois da data sem chuva
  const extraDays = canExtend ? Math.round(totalGainM3 / -perDay) : null;
  const emptiesAtWithRain = extraDays !== null && emptiesAt !== null ? new Date(new Date(emptiesAt).getTime() + extraDays * MS_PER_DAY).toISOString() : null;

  return { days, totalMm, totalGainM3, m3PerMm: weather.m3PerMm, emptiesAt, emptiesAtWithRain, extraDays };
}

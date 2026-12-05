import type { PlotWeather, RainDay } from "./api";
import { monthOf } from "./months";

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
}

/**
 * Cruza a previsão diária com a taxa m³/mm do reservatório. Função pura. Não adia o esvaziamento pela
 * chuva prevista: o ritmo das leituras já contém a chuva dos meses anteriores, e somar a prevista contaria
 * parte dela duas vezes.
 */
export function buildRainForecast(weather: PlotWeather): RainForecast {
  const days = weather.daily
    .filter((d) => d.forecast)
    .map((d) => ({ date: d.date, mm: d.precipitationMm, gainM3: weather.m3PerMm === null ? null : d.precipitationMm * weather.m3PerMm }));
  const totalMm = days.reduce((sum, d) => sum + d.mm, 0);
  // O total vem do servidor, para a seção da área e a tabela do resumo mostrarem o mesmo número
  const totalGainM3 = weather.expectedGainNext7M3;
  return { days, totalMm, totalGainM3, m3PerMm: weather.m3PerMm };
}

import { z } from "zod";

import type { RefillEvent } from "./insights.js";

const OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast";
const PAST_DAYS = 90; // Open-Meteo aceita até 92
const FORECAST_DAYS = 8; // hoje + 7 dias de previsão
const TIMEOUT_MS = 10_000;
const CACHE_TTL_MS = 6 * 3_600_000;
const DAY_MS = 86_400_000;

// Resposta de /v1/forecast com daily=precipitation_sum. Dias sem dado (início da janela de past_days) vêm null.
const openMeteoSchema = z.object({
  utc_offset_seconds: z.number(),
  daily: z.object({
    time: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)),
    precipitation_sum: z.array(z.number().nullable()),
  }),
});

export interface DailyRain {
  readonly date: string; // YYYY-MM-DD, fuso local da área
  readonly precipitationMm: number;
  readonly forecast: boolean;
}

export interface RainEvent extends RefillEvent {
  readonly rainMm: number;
}

export interface WeatherDto {
  readonly daily: readonly DailyRain[];
  readonly past30Mm: number;
  readonly next7Mm: number;
  readonly events: readonly RainEvent[];
  readonly m3PerMm: number | null;
  readonly expectedGainNext7M3: number | null;
}

export class WeatherError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "WeatherError";
  }
}

const round1 = (value: number): number => Math.round(value * 10) / 10;
const isoDay = (iso: string): string => iso.slice(0, 10);
const shiftDay = (day: string, days: number): string => new Date(Date.parse(day) + days * DAY_MS).toISOString().slice(0, 10);

export interface ParsedRain {
  readonly daily: readonly DailyRain[];
  readonly today: string; // dia local da área
}

/** Valida a resposta da Open-Meteo, descarta dias sem dado e marca previsão (dias depois de hoje no fuso da área). */
export function parseOpenMeteo(raw: unknown, now: Date): ParsedRain {
  const parsed = openMeteoSchema.safeParse(raw);
  if (!parsed.success) throw new WeatherError(`Resposta da Open-Meteo fora do formato: ${parsed.error.message}`);
  const { utc_offset_seconds: offset, daily: { time, precipitation_sum: mm } } = parsed.data;
  if (time.length !== mm.length) throw new WeatherError("Open-Meteo devolveu séries de tamanhos diferentes");

  const today = new Date(now.getTime() + offset * 1000).toISOString().slice(0, 10);
  const daily: DailyRain[] = [];
  time.forEach((date, i) => {
    const value = mm[i];
    if (value === null || value === undefined) return;
    daily.push({ date, precipitationMm: value, forecast: date > today });
  });
  return { daily, today };
}

/** Chuva nos dias (from, to]: a chuva do dia da primeira análise conta como anterior a ela. */
export function rainBetween(daily: readonly DailyRain[], from: string, to: string): number {
  const fromDay = isoDay(from);
  const toDay = isoDay(to);
  return daily.filter((d) => d.date > fromDay && d.date <= toDay).reduce((sum, d) => sum + d.precipitationMm, 0);
}

/** Cruza recargas com a chuva. Recargas que começam antes do primeiro dia com dado ficam de fora (chuva desconhecida). */
export function buildWeather(daily: readonly DailyRain[], today: string, refills: readonly RefillEvent[]): WeatherDto {
  const firstDay = daily[0]?.date;
  const events: RainEvent[] = refills
    .filter((e) => firstDay !== undefined && isoDay(e.from) >= firstDay)
    .map((e) => ({ ...e, rainMm: round1(rainBetween(daily, e.from, e.to)) }));

  const rainy = events.filter((e) => e.rainMm > 0);
  const totalRain = rainy.reduce((sum, e) => sum + e.rainMm, 0);
  // Média ponderada (Σ m³ / Σ mm): recarga com pouca chuva não distorce a razão como numa média de razões
  const m3PerMm = totalRain > 0 ? round1(rainy.reduce((sum, e) => sum + e.gainedM3, 0) / totalRain) : null;

  const past30Start = shiftDay(today, -30);
  const past30Mm = daily.filter((d) => d.date > past30Start && d.date <= today).reduce((s, d) => s + d.precipitationMm, 0);
  const next7Mm = daily.filter((d) => d.forecast).reduce((s, d) => s + d.precipitationMm, 0);

  return {
    daily,
    past30Mm: round1(past30Mm),
    next7Mm: round1(next7Mm),
    events,
    m3PerMm,
    expectedGainNext7M3: m3PerMm === null ? null : round1(round1(next7Mm) * m3PerMm),
  };
}

interface CachedRain extends ParsedRain {
  readonly fetchedAt: number;
}

// ponytail: cache em memória por área, sem limite de tamanho e perdido no restart; Redis ou tabela se houver vários processos
const cache = new Map<string, CachedRain>();

export async function fetchDailyRain(key: string, lat: number, lng: number): Promise<ParsedRain> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.fetchedAt < CACHE_TTL_MS) return hit;

  const url = new URL(OPEN_METEO_URL);
  url.search = new URLSearchParams({
    latitude: lat.toFixed(4),
    longitude: lng.toFixed(4),
    daily: "precipitation_sum",
    past_days: String(PAST_DAYS),
    forecast_days: String(FORECAST_DAYS),
    timezone: "auto",
  }).toString();

  let raw: unknown;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok) throw new WeatherError(`Open-Meteo respondeu ${response.status}: ${await response.text()}`);
    raw = await response.json();
  } catch (err) {
    if (err instanceof WeatherError) throw err;
    throw new WeatherError("Não foi possível consultar a Open-Meteo (sem rede ou tempo esgotado)", { cause: err });
  }

  const entry: CachedRain = { fetchedAt: Date.now(), ...parseOpenMeteo(raw, new Date()) };
  cache.set(key, entry);
  return entry;
}

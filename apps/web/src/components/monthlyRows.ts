/** Linhas do gráfico mensal: uma por mês, medido e projeção em chaves separadas. Puro, testável. */
import type { MonthValue } from "../insightTypes";

export interface MonthlySeries {
  readonly id: string;
  readonly name: string;
  readonly points: readonly MonthValue[];
  readonly forecast: readonly MonthValue[];
}

export type MonthRow = Readonly<Record<string, number | string | null>>;

export function forecastKey(id: string): string {
  return `${id}:f`;
}

/**
 * Meses em ordem, união de todas as séries. A projeção repete o último mês medido para a
 * linha tracejada sair do ponto real, sem lacuna.
 */
export function buildMonthRows(series: readonly MonthlySeries[]): MonthRow[] {
  const months = [...new Set(series.flatMap((s) => [...s.points, ...s.forecast].map((p) => p.month)))].sort();
  return months.map((month) => {
    const row: Record<string, number | string | null> = { month };
    for (const s of series) {
      const measured = s.points.find((p) => p.month === month)?.value ?? null;
      const last = s.points.at(-1);
      const projected = s.forecast.find((p) => p.month === month)?.value ?? (s.forecast.length > 0 && last?.month === month ? last.value : null);
      row[s.id] = measured;
      row[forecastKey(s.id)] = projected;
    }
    return row;
  });
}

/** Mês da leitura mais recente entre as séries: é o ponto destacado. */
export function currentMonthOf(series: readonly MonthlySeries[]): string | null {
  return series.map((s) => s.points.at(-1)?.month ?? "").filter((m) => m !== "").sort().at(-1) ?? null;
}

/** Primeiro e último mês projetado, para sombrear a faixa de projeção. */
export function forecastRange(series: readonly MonthlySeries[]): { readonly from: string; readonly to: string } | null {
  const months = series.flatMap((s) => s.forecast.map((p) => p.month)).sort();
  const from = months[0];
  const to = months.at(-1);
  return from && to ? { from, to } : null;
}

/**
 * Ticks "redondos" (passo 1, 2, 2,5 ou 5 × potência de 10) cobrindo [min, max]: o Recharts
 * com domínio automático gera passos como 950, que ninguém lê de relance.
 */
export function niceTicks(min: number, max: number, count = 5): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [];
  if (min === max) return [min];
  const raw = (max - min) / (count - 1);
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= raw) ?? magnitude * 10;
  const ticks: number[] = [];
  for (let v = Math.floor(min / step) * step; v <= Math.ceil(max / step) * step + step / 2; v += step) ticks.push(Number(v.toFixed(6)));
  return ticks;
}

/**
 * Cor da série: a primeira é a cor do tipo de área (--series do contexto); as demais vêm
 * da paleta categórica validada em index.css. ponytail: 4 slots; com mais áreas as cores
 * repetem, agrupar em "outras" se o painel passar disso.
 */
export function seriesColor(index: number): string {
  return index % 4 === 0 ? "var(--series)" : `var(--cat-${(index % 4) + 1})`;
}

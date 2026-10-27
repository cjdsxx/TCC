/**
 * Meses no formato "YYYY-MM" do contrato mensal. Nomes fixos em pt-BR (sem Intl) para
 * o resultado ser idêntico no browser e no Node dos testes.
 */
const LONG = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"] as const;
const SHORT = ["jan.", "fev.", "mar.", "abr.", "mai.", "jun.", "jul.", "ago.", "set.", "out.", "nov.", "dez."] as const;

function parts(month: string): { readonly year: number; readonly index: number } {
  const [y, m] = month.split("-");
  const year = Number(y);
  const index = Number(m) - 1;
  if (!Number.isInteger(year) || !Number.isInteger(index) || index < 0 || index > 11) throw new Error(`Mês inválido: ${month}`);
  return { year, index };
}

/** "2026-10" → "out." */
export function fmtMonthShort(month: string): string {
  return SHORT[parts(month).index] ?? month;
}

/** "2026-10" → "out. 2026" */
export function fmtMonth(month: string): string {
  const { year, index } = parts(month);
  return `${SHORT[index]} ${year}`;
}

/** "2026-10" → "outubro de 2026" */
export function fmtMonthLong(month: string): string {
  const { year, index } = parts(month);
  return `${LONG[index]} de ${year}`;
}

/** "2026-11" → "novembro" */
export function monthName(month: string): string {
  return LONG[parts(month).index] ?? month;
}

/** "2026-12" → "2027-01" */
export function nextMonth(month: string): string {
  const { year, index } = parts(month);
  const next = index + 1;
  return next > 11 ? `${year + 1}-01` : `${year}-${String(next + 1).padStart(2, "0")}`;
}

/** Mês local de uma data ISO ou "YYYY-MM-DD". */
export function monthOf(date: string): string {
  const d = new Date(date.length === 10 ? `${date}T12:00:00` : date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

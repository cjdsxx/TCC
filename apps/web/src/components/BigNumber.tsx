import type { IndicatorStatus } from "../api";
import { fmtDeltaLine, fmtMetric, type Delta } from "../format";
import { StatusBadge } from "./StatusBadge";

interface BigNumberProps {
  readonly label: string;
  readonly value: number | null;
  readonly unit: string;
  /** Omitido: sem linha de variação. null: ainda não há mês anterior para comparar. */
  readonly delta?: Delta | null;
  readonly status?: IndicatorStatus | null;
  readonly note?: string;
  /** hero: o número que a vista lidera; tile: resumo; card: indicador na grade. */
  readonly size?: "hero" | "tile" | "card";
}

/** Número grande primeiro, contexto depois: valor, unidade, Δ vs mês anterior e status com texto. */
export function BigNumber({ label, value, unit, delta, status, note, size = "tile" }: BigNumberProps) {
  const text = value === null ? null : fmtMetric(value, unit);
  const hasUnitWord = text !== null && unit !== "" && unit !== "%";
  const amount = text === null ? "—" : hasUnitWord ? text.slice(0, text.length - unit.length - 1) : text;

  return (
    <dl className={`bignum bignum--${size}`} role="group" aria-label={label}>
      <dt className="bignum-label">{label}</dt>
      <dd className="bignum-value">
        {amount}
        {hasUnitWord && <span className="bignum-unit"> {unit}</span>}
      </dd>
      {delta !== undefined && <dd className="bignum-delta">{delta ? fmtDeltaLine(delta) : "sem mês anterior para comparar"}</dd>}
      {status && (
        <dd className="bignum-status">
          <StatusBadge kind="indicator" status={status} />
        </dd>
      )}
      {note && <dd className="bignum-note">{note}</dd>}
    </dl>
  );
}

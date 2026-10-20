interface SparklineProps {
  readonly values: readonly number[];
  readonly label: string;
}

const W = 96;
const H = 32;
const PAD = 4;

/** Série de até 12 pontos, cor da série pelo --series do contexto, último ponto marcado. */
export function Sparkline({ values, label }: SparklineProps) {
  const points = values.slice(-12);
  if (points.length < 2) return <svg className="sparkline" viewBox={`0 0 ${W} ${H}`} aria-hidden="true" />;

  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const coords = points.map((v, i) => ({
    x: PAD + (i / (points.length - 1)) * (W - PAD * 2),
    y: H - PAD - ((v - min) / span) * (H - PAD * 2),
  }));
  const path = coords.map((c, i) => `${i === 0 ? "M" : "L"}${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(" ");
  const last = coords[coords.length - 1];

  return (
    <svg className="sparkline" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      <path d={path} fill="none" stroke="var(--series, var(--series-muted))" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={last.x} cy={last.y} r="3.5" fill="var(--series, var(--series-muted))" stroke="var(--surface)" strokeWidth="2" />
    </svg>
  );
}

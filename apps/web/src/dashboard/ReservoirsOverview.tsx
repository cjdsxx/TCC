import { BigNumber } from "../components/BigNumber";
import { EmptyState } from "../components/EmptyState";
import { MonthlyChart } from "../components/MonthlyChart";
import { fmtNumber } from "../format";
import { fmtMonthShort } from "../months";
import { ReservoirTable } from "./ReservoirTable";
import { sumComparisons, type ReservoirRow } from "./summary";

interface ReservoirsOverviewProps {
  readonly rows: readonly ReservoirRow[];
  readonly onOpenPlot: (id: string) => void;
}

/** Mesmos limiares do indicador "Nível do reservatório" no servidor. */
const THRESHOLDS = [
  { value: 50, label: "50%: atenção abaixo" },
  { value: 25, label: "25%: crítico abaixo" },
] as const;

export function ReservoirsOverview({ rows, onOpenPlot }: ReservoirsOverviewProps) {
  const measured = rows.filter((r) => r.comparison !== null && r.capacityM3 !== null && r.capacityM3 > 0);
  const volume = sumComparisons(measured.map((r) => ({ comparison: r.comparison, factor: 1 })));
  const capacity = measured.reduce((sum, r) => sum + (r.capacityM3 ?? 0), 0);
  const fillPct = volume.current !== null && capacity > 0 ? (volume.current / capacity) * 100 : null;
  const low = measured.filter((r) => r.status === "warn" || r.status === "bad").length;
  // Uma linha por reservatório, em percentual da capacidade, para caberem no mesmo eixo
  const chartSeries = measured
    .filter((r) => r.monthly.length > 0)
    .map((r) => {
      const pct = (v: number) => (v / (r.capacityM3 ?? 1)) * 100;
      return { id: r.plotId, name: r.name, points: r.monthly.map((p) => ({ month: p.month, value: pct(p.value) })), forecast: r.forecast.map((p) => ({ month: p.month, value: pct(p.value) })) };
    });

  return (
    <section className="overview" data-type="pool_capacity" aria-labelledby="reservoirs-title">
      <div className="overview-head">
        <h2 id="reservoirs-title">
          <span className="type-dot" aria-hidden="true" />
          Reservatórios
        </h2>
        <p className="muted small">Quanto de água há em cada reservatório e em que faixa de meses ele pode esvaziar no ritmo atual.</p>
      </div>
      {rows.length === 0 ? (
        <EmptyState title="Nenhum reservatório cadastrado">Desenhe ou importe um reservatório em “Mapa e áreas”.</EmptyState>
      ) : (
        <>
          <div className="tiles">
            <BigNumber
              label="Nível total dos reservatórios"
              value={fillPct}
              unit="%"
              delta={volume.delta !== null && volume.previousMonth !== null ? { value: volume.delta, unit: "m³", pct: volume.deltaPct, vsMonth: fmtMonthShort(volume.previousMonth) } : null}
              note={volume.current === null ? undefined : `${fmtNumber(Math.round(volume.current))} de ${fmtNumber(capacity)} m³ somando ${measured.length} ${measured.length === 1 ? "reservatório" : "reservatórios"}`}
            />
            <BigNumber label="Abaixo de 50% da capacidade" value={measured.length === 0 ? null : low} unit={`de ${measured.length}`} status={low === 0 ? "ok" : measured.some((r) => r.status === "bad") ? "bad" : "warn"} note="reservatórios em atenção ou crítico neste mês" />
          </div>
          <ReservoirTable rows={rows} onOpenPlot={onOpenPlot} />
          {chartSeries.length > 0 && (
            <figure className="card chart-figure">
              <figcaption>Nível de cada reservatório por mês (% da capacidade), com projeção dos próximos 3 meses</figcaption>
              <MonthlyChart series={chartSeries} unit="%" domain={[0, 100]} thresholds={THRESHOLDS} height={240} />
            </figure>
          )}
        </>
      )}
    </section>
  );
}

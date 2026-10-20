import { EmptyState } from "../components/EmptyState";
import { Sparkline } from "../components/Sparkline";
import { StatusBadge } from "../components/StatusBadge";
import { MultiLineChart, type ChartSeries } from "../components/MultiLineChart";
import { fmtDate, fmtNumber } from "../format";
import { reservoirTotals, type ReservoirRow } from "./summary";

interface ReservoirsOverviewProps {
  readonly rows: readonly ReservoirRow[];
  readonly onOpenPlot: (id: string) => void;
}

/** Mesmos limiares do indicador "Nível do reservatório" no servidor. */
const THRESHOLDS = [
  { value: 50, label: "50%: atenção abaixo" },
  { value: 25, label: "25%: crítico abaixo" },
] as const;

function ReservoirItem({ row, onOpen }: { readonly row: ReservoirRow; readonly onOpen: () => void }) {
  const pct = row.fillPct;
  const percentSeries = row.capacityM3 ? row.series.map((p) => (p.value / (row.capacityM3 ?? 1)) * 100) : [];
  return (
    <li className="level-row">
      <div className="level-name">
        <h3>{row.name}</h3>
        {row.status && <StatusBadge kind="indicator" status={row.status} />}
      </div>
      {pct === null ? (
        <p className="muted small level-bar-slot">Sem análises concluídas.</p>
      ) : (
        <div className="level-bar-slot">
          <div className="level-bar" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)} aria-label={`Nível de ${row.name}`}>
            <span className={`level-fill level-fill--${row.status ?? "info"}`} style={{ width: `${Math.min(pct, 100)}%` }} />
          </div>
          <span className="level-pct">{fmtNumber(pct)}%</span>
        </div>
      )}
      <p className="small level-note">
        {row.volumeM3 !== null && row.capacityM3 !== null && `${fmtNumber(row.volumeM3)} de ${fmtNumber(row.capacityM3)} m³. `}
        {row.emptiesAt ? `Esvazia por volta de ${fmtDate(row.emptiesAt)}.` : pct !== null ? "Sem previsão de esvaziamento." : ""}
      </p>
      <Sparkline values={percentSeries} label={`Evolução do nível de ${row.name}`} />
      <button type="button" className="btn btn--ghost btn--small" onClick={onOpen} aria-label={`Ver ${row.name} no mapa`}>
        Ver no mapa
      </button>
    </li>
  );
}

export function ReservoirsOverview({ rows, onOpenPlot }: ReservoirsOverviewProps) {
  const totals = reservoirTotals(rows);
  // Uma linha por reservatório, em percentual da capacidade; sem capacidade não há percentual
  const levelSeries: ChartSeries[] = rows
    .filter((r) => r.capacityM3 !== null && r.series.length > 1)
    .map((r) => ({ id: r.plotId, name: r.name, points: r.series.map((p) => ({ t: p.t, value: (p.value / (r.capacityM3 ?? 1)) * 100 })) }));

  return (
    <section className="overview" data-type="pool_capacity" aria-labelledby="reservoirs-title">
      <div className="overview-head">
        <h2 id="reservoirs-title">
          <span className="type-dot" aria-hidden="true" />
          Reservatórios
        </h2>
        <p className="muted small">Quanto de água há em cada reservatório e quando ele deve esvaziar no ritmo atual de irrigação.</p>
      </div>
      {rows.length === 0 ? (
        <EmptyState title="Nenhum reservatório cadastrado">Desenhe ou importe um reservatório em “Mapa e áreas”.</EmptyState>
      ) : (
        <div className="overview-grid">
          <div className="card overview-total">
            <dl className="hero-number">
              <dt>Nível total dos reservatórios</dt>
              <dd className="hero-value">{totals.fillPct === null ? "—" : `${fmtNumber(totals.fillPct)}%`}</dd>
              <dd className="muted small">
                {fmtNumber(totals.volumeM3)} de {fmtNumber(totals.capacityM3)} m³ somando {rows.length} {rows.length === 1 ? "reservatório" : "reservatórios"}
              </dd>
            </dl>
            {levelSeries.length > 0 && (
              <figure className="chart-figure">
                <figcaption>Nível de cada reservatório ao longo do tempo</figcaption>
                <MultiLineChart series={levelSeries} unit="%" domain={[0, 100]} thresholds={THRESHOLDS} height={230} />
              </figure>
            )}
          </div>
          <ul className="card level-list" aria-label="Nível de cada reservatório">
            {rows.map((row) => (
              <ReservoirItem key={row.plotId} row={row} onOpen={() => onOpenPlot(row.plotId)} />
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

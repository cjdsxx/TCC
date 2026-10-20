import { EmptyState } from "../components/EmptyState";
import { Sparkline } from "../components/Sparkline";
import { StatusBadge } from "../components/StatusBadge";
import { Tile } from "../components/Tile";
import { TimeChart } from "../components/TimeChart";
import { fmtNumber } from "../format";
import { eucalyptusTotals, type EucalyptusRow } from "./summary";

interface EucalyptusOverviewProps {
  readonly rows: readonly EucalyptusRow[];
  readonly onOpenPlot: (id: string) => void;
}

const dash = <span className="muted">—</span>;

export function EucalyptusOverview({ rows, onOpenPlot }: EucalyptusOverviewProps) {
  const totals = eucalyptusTotals(rows);

  return (
    <section className="overview" data-type="eucalyptus_count" aria-labelledby="eucalyptus-title">
      <div className="overview-head">
        <h2 id="eucalyptus-title">
          <span className="type-dot" aria-hidden="true" />
          Eucalipto
        </h2>
        <p className="muted small">Árvores contadas na imagem de satélite e a madeira que elas devem render no corte.</p>
      </div>
      {rows.length === 0 ? (
        <EmptyState title="Nenhum talhão de eucalipto cadastrado">Desenhe ou importe um talhão em “Mapa e áreas”.</EmptyState>
      ) : (
        <>
          <div className="tiles" aria-label="Resumo do eucalipto" role="group">
            <Tile label="Produção estimada de madeira" value={totals.woodM3 === null ? "—" : `${fmtNumber(totals.woodM3)} m³`} note="soma dos talhões, estimativa configurável" />
            <Tile label="Árvores por hectare" value={totals.treesPerHa === null ? "—" : fmtNumber(totals.treesPerHa)} note="média ponderada pela área" />
            <Tile label="Falhas de plantio" value={totals.gapPct === null ? "—" : `${fmtNumber(totals.gapPct)}%`} note="covas sem árvore sobre o planejado" />
          </div>
          <div className="overview-grid overview-grid--table">
            <div className="card table-wrap">
              <table aria-label="Talhões de eucalipto">
                <thead>
                  <tr>
                    <th scope="col">Talhão</th>
                    <th scope="col" className="num">Madeira</th>
                    <th scope="col" className="num">Árvores/ha</th>
                    <th scope="col">Falhas de plantio</th>
                    <th scope="col">Evolução</th>
                    <th scope="col"><span className="visually-hidden">Ações</span></th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.plotId}>
                      <th scope="row">{r.name}</th>
                      <td className="num">{r.woodM3 === null ? dash : `${fmtNumber(r.woodM3)} m³`}</td>
                      <td className="num">{r.treesPerHa === null ? dash : fmtNumber(r.treesPerHa)}</td>
                      <td>
                        {r.gapPct === null || r.gapStatus === null ? (
                          <span className="muted small">Sem análises concluídas.</span>
                        ) : (
                          <span className="gap-cell">
                            {fmtNumber(r.gapPct)}% <StatusBadge kind="indicator" status={r.gapStatus} />
                          </span>
                        )}
                      </td>
                      <td>
                        <Sparkline values={r.woodSeries.map((p) => p.value)} label={`Evolução de ${r.name}`} />
                      </td>
                      <td>
                        <button type="button" className="btn btn--ghost btn--small" onClick={() => onOpenPlot(r.plotId)} aria-label={`Ver ${r.name} no mapa`}>
                          Ver no mapa
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {totals.woodHistory.length > 1 && (
              <figure className="card chart-figure">
                <figcaption>Produção estimada de madeira ao longo do tempo (m³)</figcaption>
                {/* Eixo a partir de zero: a contagem oscila poucos por cento entre análises e um eixo "auto" faria isso parecer queda forte */}
                <TimeChart points={totals.woodHistory} unit="m³" domain={[0, "auto"]} height={210} />
              </figure>
            )}
          </div>
        </>
      )}
    </section>
  );
}

import { BigNumber } from "../components/BigNumber";
import { EmptyState } from "../components/EmptyState";
import { MonthlyChart } from "../components/MonthlyChart";
import type { Delta } from "../format";
import { fmtMonthShort } from "../months";
import { EucalyptusTable } from "./EucalyptusTable";
import { sumComparisons, weightedAverage, type EucalyptusRow, type TotalDelta } from "./summary";

interface EucalyptusOverviewProps {
  readonly rows: readonly EucalyptusRow[];
  readonly onOpenPlot: (id: string) => void;
}

function toDelta(total: TotalDelta, unit: string): Delta | null {
  if (total.delta === null || total.previousMonth === null) return null;
  return { value: total.delta, unit, pct: total.deltaPct, vsMonth: fmtMonthShort(total.previousMonth) };
}

export function EucalyptusOverview({ rows, onOpenPlot }: EucalyptusOverviewProps) {
  const trees = sumComparisons(rows.map((r) => ({ comparison: r.comparison, factor: 1 })));
  const wood = sumComparisons(rows.filter((r) => r.woodPerTree !== null).map((r) => ({ comparison: r.comparison, factor: r.woodPerTree ?? 0 })));
  const gap = weightedAverage(rows.map((r) => ({ value: r.gapPct, weight: r.plannedTrees })));
  const chartSeries = rows
    .filter((r) => r.monthly.length > 0)
    .map((r) => ({ id: r.plotId, name: r.name, points: r.monthly.map((p) => ({ month: p.month, value: p.value })), forecast: r.forecast }));

  return (
    <section className="overview" data-type="eucalyptus_count" aria-labelledby="eucalyptus-title">
      <div className="overview-head">
        <h2 id="eucalyptus-title">
          <span className="type-dot" aria-hidden="true" />
          Eucalipto
        </h2>
        <p className="muted small">Árvores contadas na imagem de cada mês e a madeira que elas devem render no corte.</p>
      </div>
      {rows.length === 0 ? (
        <EmptyState title="Nenhum talhão de eucalipto cadastrado">Desenhe ou importe um talhão em “Mapa e áreas”.</EmptyState>
      ) : (
        <>
          <div className="tiles" role="group" aria-label="Resumo do eucalipto">
            <BigNumber label="Árvores nos talhões" value={trees.current} unit="árvores" delta={toDelta(trees, "árvores")} />
            <BigNumber label="Madeira estimada" value={wood.current} unit="m³" delta={toDelta(wood, "m³")} note="soma dos talhões; volume por árvore configurável" />
            <BigNumber label="Falhas de plantio" value={gap} unit="%" note="todos os talhões: covas sem árvore sobre as covas planejadas" />
          </div>
          <EucalyptusTable rows={rows} onOpenPlot={onOpenPlot} />
          {chartSeries.length > 0 && (
            <figure className="card chart-figure">
              <figcaption>Árvores contadas por mês em cada talhão, com projeção dos próximos 3 meses</figcaption>
              {/* Eixo ajustado à faixa medida: a contagem oscila poucos por cento e, a partir de zero, a tendência some */}
              <MonthlyChart series={chartSeries} unit="árvores" height={240} />
            </figure>
          )}
        </>
      )}
    </section>
  );
}

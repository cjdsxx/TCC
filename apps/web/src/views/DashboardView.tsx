import { useQueries, useQuery } from "@tanstack/react-query";

import type { Plot, PlotInsights } from "../api";
import { EmptyState } from "../components/EmptyState";
import { EucalyptusOverview } from "../dashboard/EucalyptusOverview";
import { ReservoirsOverview } from "../dashboard/ReservoirsOverview";
import { toEucalyptusRow, toReservoirRow } from "../dashboard/summary";
import { insightsQuery, plotsQuery } from "../queries";

interface DashboardViewProps {
  readonly onOpenPlot: (id: string) => void;
}

/** Enquanto os indicadores carregam (ou se falharem), a área aparece sem números. */
function emptyInsights(plot: Plot): PlotInsights {
  return { plotId: plot.id, name: plot.name, areaHa: plot.areaHa, settings: plot.settings ?? {}, byType: {}, alerts: [] };
}

export function DashboardView({ onOpenPlot }: DashboardViewProps) {
  const plots = useQuery(plotsQuery);
  const plotList = plots.data ?? [];
  const insights = useQueries({ queries: plotList.map((p) => insightsQuery(p.id)) });

  const byPlot = plotList.map((plot, i) => ({ plot, insights: insights[i]?.data ?? emptyInsights(plot) }));
  const reservoirs = byPlot.filter((p) => p.plot.kind === "reservoir").map((p) => toReservoirRow(p.insights));
  const eucalyptus = byPlot.filter((p) => p.plot.kind === "eucalyptus").map((p) => toEucalyptusRow(p.insights));
  // O backend já prefixa a mensagem com o nome da área; aqui o nome vira a coluna própria.
  const alerts = byPlot.flatMap(({ insights: i }) =>
    i.alerts.map((a) => ({ ...a, plotName: i.name, plotId: i.plotId, message: a.message.replace(`${i.name}: `, "") })),
  );
  const insightsFailed = insights.some((q) => q.isError);

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Painel</h1>
          <p>Talhões de eucalipto e reservatórios monitorados pela imagem de satélite.</p>
        </div>
      </header>

      {plots.isError && (
        <p role="alert" className="error">
          Não foi possível carregar as áreas: {plots.error.message}
        </p>
      )}

      <section className="card" aria-labelledby="alerts-title">
        <div className="card-head">
          <h2 id="alerts-title">Alertas</h2>
          <p>Indicadores fora do limite configurado em cada área.</p>
        </div>
        {alerts.length === 0 ? (
          <EmptyState title={insightsFailed ? "Indicadores indisponíveis" : "Sem alertas"}>
            {insightsFailed ? "O servidor de indicadores não respondeu. Tente novamente em instantes." : "Nenhuma área ultrapassou os limites configurados."}
          </EmptyState>
        ) : (
          <ul className="alert-list">
            {alerts.map((a) => (
              <li key={`${a.plotId}-${a.type}-${a.message}`} className={`alert alert--${a.level}`}>
                <span className="alert-plot">{a.plotName}</span>
                <span>{a.message}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {plots.isSuccess && plotList.length === 0 ? (
        <EmptyState title="Nenhuma área ainda">Vá em “Mapa e áreas” e desenhe ou importe a primeira.</EmptyState>
      ) : (
        <>
          <EucalyptusOverview rows={eucalyptus} onOpenPlot={onOpenPlot} />
          <ReservoirsOverview rows={reservoirs} onOpenPlot={onOpenPlot} />
        </>
      )}
    </>
  );
}

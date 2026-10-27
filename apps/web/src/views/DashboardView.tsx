import { useState } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";

import type { Plot, PlotInsights } from "../api";
import { EmptyState } from "../components/EmptyState";
import { AlertList } from "../dashboard/AlertList";
import { DashboardTabs } from "../dashboard/DashboardTabs";
import { EucalyptusOverview } from "../dashboard/EucalyptusOverview";
import { ReservoirsOverview } from "../dashboard/ReservoirsOverview";
import { latestMonth, toEucalyptusRow, toReservoirRow } from "../dashboard/summary";
import { ANALYSIS_TYPE_BY_KIND, type PlotKind } from "../kinds";
import { fmtMonthLong, monthName, nextMonth } from "../months";
import { insightsQuery, plotsQuery } from "../queries";

interface DashboardViewProps {
  readonly onOpenPlot: (id: string) => void;
}

/** Enquanto os indicadores carregam (ou se falharem), a área aparece sem números. */
function emptyInsights(plot: Plot): PlotInsights {
  return { plotId: plot.id, name: plot.name, areaHa: plot.areaHa, settings: plot.settings ?? {}, byType: {}, alerts: [] };
}

export function DashboardView({ onOpenPlot }: DashboardViewProps) {
  const [tab, setTab] = useState<PlotKind>("eucalyptus");
  const plots = useQuery(plotsQuery);
  const plotList = plots.data ?? [];
  const insights = useQueries({ queries: plotList.map((p) => insightsQuery(p.id)) });

  const byPlot = plotList.map((plot, i) => ({ plot, insights: insights[i]?.data ?? emptyInsights(plot) }));
  const reservoirs = byPlot.filter((p) => p.plot.kind === "reservoir").map((p) => toReservoirRow(p.insights));
  const eucalyptus = byPlot.filter((p) => p.plot.kind === "eucalyptus").map((p) => toEucalyptusRow(p.insights));
  // O servidor já prefixa a mensagem com o nome da área; aqui o nome vira a coluna própria.
  // Só os alertas do tipo de área da aba ativa
  const alerts = byPlot.flatMap(({ insights: i }) =>
    i.alerts.filter((a) => a.type === ANALYSIS_TYPE_BY_KIND[tab]).map((a) => ({ ...a, plotName: i.name, plotId: i.plotId, message: a.message.replace(`${i.name}: `, "") })),
  );
  const insightsFailed = insights.some((q) => q.isError);
  const month = latestMonth(byPlot.map((p) => p.insights));

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Painel</h1>
          {month ? (
            <p className="summary-line">
              <strong>Resumo de {fmtMonthLong(month)}</strong>
              <span className="muted">próxima leitura prevista: {monthName(nextMonth(month))}</span>
            </p>
          ) : (
            <p>Uma leitura por área por mês: como está, o que mudou e para onde vai.</p>
          )}
        </div>
      </header>

      {plots.isError && (
        <p role="alert" className="error">
          Não foi possível carregar as áreas: {plots.error.message}
        </p>
      )}

      <DashboardTabs active={tab} counts={{ eucalyptus: eucalyptus.length, reservoir: reservoirs.length }} onChange={setTab} />

      {plots.isSuccess && plotList.length === 0 ? (
        <EmptyState title="Nenhuma área ainda">Vá em “Mapa e áreas” e desenhe ou importe a primeira.</EmptyState>
      ) : (
        <div id={`painel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`} className="tabpanel">
          <AlertList alerts={alerts} unavailable={insightsFailed} onOpenPlot={onOpenPlot} />
          {tab === "eucalyptus" ? <EucalyptusOverview rows={eucalyptus} onOpenPlot={onOpenPlot} /> : <ReservoirsOverview rows={reservoirs} onOpenPlot={onOpenPlot} />}
        </div>
      )}
    </>
  );
}

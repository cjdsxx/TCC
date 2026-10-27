import { useQueries } from "@tanstack/react-query";

import type { Plot } from "./api";
import { plotStatus, type PlotStatus } from "./dashboard/summary";
import { insightsQuery } from "./queries";

/** Status (ok/atenção/crítico) de cada área a partir dos seus alertas; só as já carregadas entram. */
export function usePlotStatuses(plots: readonly Plot[]): ReadonlyMap<string, PlotStatus> {
  const insights = useQueries({ queries: plots.map((p) => insightsQuery(p.id)) });
  return new Map(insights.flatMap((q) => (q.data ? [[q.data.plotId, plotStatus(q.data)] as const] : [])));
}

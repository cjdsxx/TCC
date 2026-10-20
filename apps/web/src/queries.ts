import { queryOptions } from "@tanstack/react-query";

import { api, type Analysis } from "./api";
import { isPending } from "./format";

export const typesQuery = queryOptions({ queryKey: ["analysis-types"], queryFn: api.listTypes });

export const plotsQuery = queryOptions({ queryKey: ["plots"], queryFn: api.listPlots });

export function hasPendingAnalysis(analyses: readonly Analysis[] | undefined): boolean {
  return analyses?.some((a) => isPending(a.status)) ?? false;
}

/** Enquanto houver job pendente, atualiza a cada segundo. */
export function analysesQuery(plotId: string | null) {
  return queryOptions({
    queryKey: ["analyses", plotId],
    queryFn: () => api.listAnalyses(plotId),
    refetchInterval: (query) => (hasPendingAnalysis(query.state.data) ? 1000 : false),
  });
}

/** `version` muda quando uma análise do talhão conclui, forçando nova busca da série. */
export function insightsQuery(plotId: string, version = 0) {
  return queryOptions({ queryKey: ["insights", plotId, version], queryFn: () => api.getPlotInsights(plotId) });
}

/** Chuva só existe para reservatório; o servidor responde 503 sem internet, então sem retentativa. */
export function weatherQuery(plotId: string) {
  return queryOptions({ queryKey: ["weather", plotId], queryFn: () => api.getPlotWeather(plotId), retry: false, staleTime: 30 * 60_000 });
}

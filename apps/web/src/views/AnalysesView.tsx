import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { AnalysesTable } from "../AnalysesTable";
import { AnalysisDetail } from "../AnalysisDetail";
import { api } from "../api";
import { EmptyState } from "../components/EmptyState";
import { typeLabel } from "../format";
import { analysesQuery, plotsQuery, typesQuery } from "../queries";

interface AnalysesViewProps {
  readonly selectedId: string | null;
  readonly onSelect: (id: string) => void;
}

export function AnalysesView({ selectedId, onSelect }: AnalysesViewProps) {
  const [plotFilter, setPlotFilter] = useState<string>("");
  const [typeFilter, setTypeFilter] = useState<string>("");

  const types = useQuery(typesQuery);
  const plots = useQuery(plotsQuery);
  const analyses = useQuery(analysesQuery(plotFilter || null));
  const queryClient = useQueryClient();
  const deleteAnalysis = useMutation({
    mutationFn: api.deleteAnalysis,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["analyses"] }),
  });

  const plotsById = new Map((plots.data ?? []).map((p) => [p.id, p] as const));
  const filtered = (analyses.data ?? []).filter((a) => typeFilter === "" || a.type === typeFilter);
  const selected = analyses.data?.find((a) => a.id === selectedId) ?? null;

  return (
    <>
      <header className="page-header">
        <h1>Análises</h1>
        <p>Todas as análises enviadas, com o resultado e as detecções.</p>
      </header>

      <div className="analyses-layout">
        <section className="card" aria-labelledby="history-title">
          <div className="card-head">
            <h2 id="history-title">Histórico</h2>
            <div className="filters">
              <label className="field">
                Área
                <select value={plotFilter} aria-label="Filtrar por área" onChange={(e) => setPlotFilter(e.target.value)}>
                  <option value="">Todos</option>
                  {(plots.data ?? []).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                Tipo
                <select value={typeFilter} aria-label="Filtrar por tipo" onChange={(e) => setTypeFilter(e.target.value)}>
                  <option value="">Todos</option>
                  {(types.data ?? []).map((t) => (
                    <option key={t.type} value={t.type}>
                      {typeLabel(t.type)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {analyses.isError && (
            <p role="alert" className="error">
              Não foi possível carregar o histórico: {analyses.error.message}
            </p>
          )}
          {analyses.isSuccess && filtered.length === 0 ? (
            <EmptyState title="Nenhuma análise encontrada">Mude os filtros ou rode uma análise a partir do mapa.</EmptyState>
          ) : (
            <AnalysesTable analyses={filtered} plotsById={plotsById} selectedId={selectedId} onSelect={onSelect} />
          )}
        </section>

        {selected ? (
          <AnalysisDetail
            analysis={selected}
            plot={selected.plotId ? plotsById.get(selected.plotId) : undefined}
            onDelete={() => deleteAnalysis.mutate(selected.id)}
            deleteState={{ isPending: deleteAnalysis.isPending, error: deleteAnalysis.error }}
          />
        ) : (
          <section className="card">
            <h2>Detalhe</h2>
            <EmptyState title="Selecione uma análise">Clique na data de uma linha para ver a imagem, o overlay das detecções e a métrica.</EmptyState>
          </section>
        )}
      </div>
    </>
  );
}

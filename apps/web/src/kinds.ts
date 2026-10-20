/** Tipos de área do contrato `plots.kind`. Sem imports para o parser de CSV rodar no Node. */
export type PlotKind = "eucalyptus" | "reservoir";

export const PLOT_KINDS: readonly PlotKind[] = ["eucalyptus", "reservoir"];

export const KIND_LABEL: Readonly<Record<PlotKind, string>> = {
  eucalyptus: "Talhão de eucalipto",
  reservoir: "Reservatório",
};

/** Cada tipo de área tem um único tipo de análise: as telas nunca pedem para escolher. */
export const ANALYSIS_TYPE_BY_KIND: Readonly<Record<PlotKind, string>> = {
  eucalyptus: "eucalyptus_count",
  reservoir: "pool_capacity",
};

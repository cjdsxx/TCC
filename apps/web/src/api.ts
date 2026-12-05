import type { Polygon } from "geojson";

import { request, sendJson } from "./http";
import type { PlotInsights, PlotWeather } from "./insightTypes";
import type { PlotKind } from "./kinds";

export { ApiError } from "./http";
export type { PlotKind } from "./kinds";
export type * from "./insightTypes";

export type AnalysisStatus = "queued" | "running" | "done" | "failed";

export interface AdapterInfo {
  readonly type: string;
  readonly name: string;
  readonly version: string;
}

export interface Detection {
  readonly x: number;
  readonly y: number;
  readonly w?: number;
  readonly h?: number;
  readonly label?: string;
  readonly score?: number;
}

export interface AnalysisResult {
  readonly summary: {
    readonly metric: string;
    readonly value: number;
    readonly unit: string;
    readonly error?: number;
    /** Medida do algoritmo ou número de referência posto no lugar dela; ausente vale como medida. */
    readonly basis?: "measured" | "reference";
  };
  readonly detections?: readonly Detection[];
  readonly overlay_png_base64?: string;
  readonly source?: string;
  readonly warnings?: readonly string[];
}

export interface Bbox {
  readonly west: number;
  readonly south: number;
  readonly east: number;
  readonly north: number;
}

/** Metadados da captura de satélite; null em análises por upload. */
export interface AnalysisParams {
  readonly metersPerPixel?: number;
  readonly width?: number;
  readonly height?: number;
  readonly areaHa?: number;
  readonly captureMs?: number;
  readonly bbox?: Bbox;
}

export interface Analysis {
  readonly id: string;
  readonly type: string;
  readonly status: AnalysisStatus;
  readonly plotId: string | null;
  readonly imageUrl: string;
  readonly params: AnalysisParams | null;
  readonly result: AnalysisResult | null;
  readonly error: string | null;
  readonly createdAt: string;
  /** Data da imagem enviada, quando o usuário a informou. */
  readonly takenAt?: string | null;
  readonly startedAt: string | null;
  readonly finishedAt: string | null;
}

export interface PlotSettings {
  /** Eucalipto */
  readonly expectedTreesPerHa?: number;
  readonly woodVolumePerTreeM3?: number;
  readonly treeSpacingM?: number;
  /** Reservatório */
  readonly irrigationM3PerDay?: number;
  readonly poolCapacityM3?: number;
  readonly poolMaxDepthM?: number;
  readonly poolSlopeHV?: number;
}

export interface Plot {
  readonly id: string;
  readonly name: string;
  readonly kind: PlotKind;
  readonly geometry: Polygon;
  readonly areaHa: number;
  readonly createdAt: string;
  /** Ausente em registros criados antes da coluna existir. */
  readonly settings?: PlotSettings;
}

export const api = {
  listTypes: (): Promise<AdapterInfo[]> => request("/analysis-types"),
  listPlots: (): Promise<Plot[]> => request("/plots"),
  createPlot: (input: { name: string; kind: PlotKind; geometry: Polygon }): Promise<Plot> => sendJson("POST", "/plots", input),
  analyzePlot: (input: { plotId: string; type: string }): Promise<Analysis> =>
    sendJson("POST", `/plots/${input.plotId}/analyses`, { type: input.type }),
  updatePlotSettings: (input: { plotId: string; settings: PlotSettings }): Promise<Plot> =>
    sendJson("PATCH", `/plots/${input.plotId}`, input.settings),
  deletePlot: (plotId: string): Promise<void> => request(`/plots/${plotId}`, { method: "DELETE" }),
  getPlotInsights: (plotId: string): Promise<PlotInsights> => request(`/plots/${plotId}/insights`),
  getPlotWeather: (plotId: string): Promise<PlotWeather> => request(`/plots/${plotId}/weather`),
  listAnalyses: (plotId: string | null): Promise<Analysis[]> =>
    request(plotId ? `/analyses?plotId=${encodeURIComponent(plotId)}` : "/analyses"),
  getAnalysis: (id: string): Promise<Analysis> => request(`/analyses/${id}`),
  deleteAnalysis: (id: string): Promise<void> => request(`/analyses/${id}`, { method: "DELETE" }),
  /** Com `plotId`, a imagem vira a leitura mensal da área (o tipo deve ser o da área). */
  createAnalysis: (input: { type: string; image: File; plotId?: string; takenAt?: string }): Promise<Analysis> => {
    const form = new FormData();
    form.append("type", input.type);
    if (input.plotId) form.append("plotId", input.plotId);
    if (input.takenAt) form.append("takenAt", input.takenAt);
    form.append("image", input.image);
    return request("/analyses", { method: "POST", body: form });
  },
} as const;

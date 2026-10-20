import type { Analysis, Bbox } from "./api";

export interface MapOverlay {
  readonly url: string;
  readonly bbox: Bbox;
}

export function hasOverlay(analysis: Analysis): boolean {
  return analysis.status === "done" && Boolean(analysis.result?.overlay_png_base64) && analysis.params?.bbox !== undefined;
}

/** A análise clicada, se tiver overlay; senão a mais recente concluída com overlay (lista vem em created_at DESC). */
export function pickOverlayAnalysis(analyses: readonly Analysis[], selectedId: string | null): Analysis | null {
  const selected = analyses.find((a) => a.id === selectedId);
  if (selected && hasOverlay(selected)) return selected;
  return analyses.find(hasOverlay) ?? null;
}

export function toMapOverlay(analysis: Analysis | null): MapOverlay | null {
  const png = analysis?.result?.overlay_png_base64;
  const bbox = analysis?.params?.bbox;
  if (!png || !bbox) return null;
  return { url: `data:image/png;base64,${png}`, bbox };
}

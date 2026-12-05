import type { SubmitEvent } from "react";

import { KIND_LABEL, PLOT_KINDS, type PlotKind } from "./kinds";

interface DrawPlotFormProps {
  readonly vertexCount: number;
  readonly isCreating: boolean;
  readonly onSave: (input: { name: string; kind: PlotKind }) => void;
  readonly onCancel: () => void;
}

function isPlotKind(value: unknown): value is PlotKind {
  return PLOT_KINDS.some((k) => k === value);
}

export function DrawPlotForm({ vertexCount, isCreating, onSave, onCancel }: DrawPlotFormProps) {
  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = data.get("name");
    const kind = data.get("kind");
    if (vertexCount < 3 || typeof name !== "string" || name.trim() === "" || !isPlotKind(kind)) return;
    onSave({ name: name.trim(), kind });
  };

  return (
    // Fora do mapa, para o formulário não engolir cliques destinados aos vértices
    <form className="draw-form" onSubmit={handleSubmit} aria-label="Nova área">
      <p>Clique no mapa para marcar os vértices ({vertexCount})</p>
      <label className="field">
        Nome
        <input name="name" required autoFocus placeholder="Ex.: Talhão 12" />
      </label>
      <fieldset className="kind-choice">
        <legend>Tipo de área</legend>
        {PLOT_KINDS.map((kind) => (
          <label key={kind} className="check" data-kind={kind}>
            <input type="radio" name="kind" value={kind} required defaultChecked={kind === "eucalyptus"} />
            <span className="type-dot" aria-hidden="true" />
            {KIND_LABEL[kind]}
          </label>
        ))}
        <p className="muted small">
          Em reservatório, trace o contorno pela borda. A área do contorno entra na conta do volume, e um contorno bem mais largo que a água faz a
          leitura ser recusada.
        </p>
      </fieldset>
      <div className="form-actions">
        <button type="submit" className="btn btn--primary btn--small" disabled={vertexCount < 3 || isCreating}>
          Salvar área
        </button>
        <button type="button" className="btn btn--small" onClick={onCancel}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

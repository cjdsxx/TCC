import type { SubmitEvent } from "react";

import type { PlotSettings } from "./api";
import type { PlotKind } from "./kinds";

interface PlotSettingsFormProps {
  readonly kind: PlotKind;
  readonly settings: PlotSettings;
  readonly onSave: (settings: PlotSettings) => void;
  readonly isPending: boolean;
  readonly error: Error | null;
}

interface Field {
  readonly key: keyof PlotSettings;
  readonly label: string;
  readonly unit: string;
}

/** Cada tipo de área só mostra os campos que alimentam os seus indicadores. */
const FIELDS: Readonly<Record<PlotKind, readonly Field[]>> = {
  eucalyptus: [
    { key: "expectedTreesPerHa", label: "Densidade planejada", unit: "árvores/ha" },
    { key: "woodVolumePerTreeM3", label: "Volume de madeira por árvore", unit: "m³" },
    { key: "treeSpacingM", label: "Distância entre árvores na linha", unit: "m" },
    { key: "dropWarnPct", label: "Queda mensal para atenção", unit: "%" },
    { key: "dropBadPct", label: "Queda mensal crítica", unit: "%" },
  ],
  reservoir: [
    { key: "poolCapacityM3", label: "Capacidade do reservatório", unit: "m³" },
    { key: "irrigationM3PerDay", label: "Consumo diário de irrigação", unit: "m³/dia" },
    { key: "poolMaxDepthM", label: "Profundidade máxima", unit: "m" },
    { key: "poolSlopeHV", label: "Talude", unit: "H:V" },
  ],
};

function readNumber(data: FormData, key: string): number | undefined {
  const raw = data.get(key);
  if (typeof raw !== "string" || raw.trim() === "") return undefined;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

export function PlotSettingsForm({ kind, settings, onSave, isPending, error }: PlotSettingsFormProps) {
  const fields = FIELDS[kind];
  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    onSave(Object.fromEntries(fields.map((f) => [f.key, readNumber(data, f.key)])));
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="field-grid">
        {fields.map((f) => (
          <label key={f.key} className="field">
            {f.label} ({f.unit})
            <input name={f.key} type="number" min="0" step="any" inputMode="decimal" defaultValue={settings[f.key] ?? ""} placeholder="Não definido" />
          </label>
        ))}
      </div>
      <div className="form-actions">
        <button type="submit" className="btn btn--small" disabled={isPending}>
          {isPending ? "Salvando..." : "Salvar configurações"}
        </button>
        <span className="muted small">Os alvos e alertas são calculados a partir destes valores.</span>
      </div>
      {error && (
        <p role="alert" className="error">
          Não foi possível salvar: {error.message}
        </p>
      )}
    </form>
  );
}

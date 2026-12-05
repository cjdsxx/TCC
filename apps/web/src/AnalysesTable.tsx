import type { Analysis, Plot } from "./api";
import { StatusBadge } from "./components/StatusBadge";
import { fmtDateTime, fmtValue, typeLabel } from "./format";

interface AnalysesTableProps {
  readonly analyses: readonly Analysis[];
  readonly plotsById: ReadonlyMap<string, Plot>;
  readonly selectedId: string | null;
  readonly onSelect: (id: string) => void;
}

export function AnalysesTable({ analyses, plotsById, selectedId, onSelect }: AnalysesTableProps) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th scope="col">Quando</th>
            <th scope="col">Área</th>
            <th scope="col">Tipo</th>
            <th scope="col">Status</th>
            <th scope="col">Resultado</th>
          </tr>
        </thead>
        <tbody>
          {analyses.map((a) => (
            <tr key={a.id} aria-selected={a.id === selectedId}>
              <td>
                <button type="button" className="row-button" onClick={() => onSelect(a.id)} aria-label={`Abrir análise de ${fmtDateTime(a.createdAt)}`}>
                  {fmtDateTime(a.createdAt)}
                </button>
              </td>
              <td>{a.plotId ? (plotsById.get(a.plotId)?.name ?? "Área removida") : <span className="muted">Imagem avulsa</span>}</td>
              <td>{typeLabel(a.type)}</td>
              <td>
                <StatusBadge kind="analysis" status={a.status} />
              </td>
              <td>
                {a.result ? fmtValue(a.result.summary.value, a.result.summary.unit) : <span className="muted">{a.error ? "Erro" : "—"}</span>}
                {a.result?.summary.basis === "reference" && <span className="muted small"> (referência)</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

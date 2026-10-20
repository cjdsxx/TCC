import type { CsvArea } from "./csv";
import { fmtNumber } from "./format";
import { KIND_LABEL } from "./kinds";

/** Resultado do cadastro de uma área; ausente antes de enviar. */
export type ImportOutcome = { readonly ok: true } | { readonly ok: false; readonly message: string };

interface CsvPreviewTableProps {
  readonly areas: readonly CsvArea[];
  readonly outcomes: ReadonlyMap<string, ImportOutcome> | null;
}

function Situation({ area, outcome }: { readonly area: CsvArea; readonly outcome: ImportOutcome | undefined }) {
  if (area.errors.length > 0) {
    return (
      <>
        <span className="badge badge--bad">Com erro, não será cadastrada</span>
        <ul className="row-errors">
          {area.errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      </>
    );
  }
  if (!outcome) return <span className="badge badge--info">Pronta para cadastrar</span>;
  if (outcome.ok) return <span className="badge badge--ok">Cadastrada</span>;
  return (
    <>
      <span className="badge badge--bad">Não cadastrada</span>
      <ul className="row-errors">
        <li>{outcome.message}</li>
      </ul>
    </>
  );
}

export function CsvPreviewTable({ areas, outcomes }: CsvPreviewTableProps) {
  return (
    <div className="table-wrap">
      <table aria-label="Áreas encontradas no arquivo">
        <thead>
          <tr>
            <th scope="col">Nome</th>
            <th scope="col">Tipo</th>
            <th scope="col" className="num">
              Vértices
            </th>
            <th scope="col" className="num">
              Área estimada
            </th>
            <th scope="col">Situação</th>
          </tr>
        </thead>
        <tbody>
          {areas.map((area) => (
            <tr key={area.name} data-kind={area.kind ?? undefined}>
              <th scope="row">{area.name}</th>
              <td>
                {area.kind ? (
                  <span className="kind-line">
                    <span className="type-dot" aria-hidden="true" />
                    {KIND_LABEL[area.kind]}
                  </span>
                ) : (
                  <span className="muted">desconhecido</span>
                )}
              </td>
              <td className="num">{area.vertices.length}</td>
              <td className="num">{area.vertices.length >= 3 ? `${fmtNumber(area.areaHa)} ha` : "—"}</td>
              <td>
                <Situation area={area} outcome={outcomes?.get(area.name)} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

import { useId, useState, type ChangeEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "./api";
import { parseAreasCsv, toPolygon, type CsvArea, type CsvParseResult } from "./csv";
import { CsvPreviewTable, type ImportOutcome } from "./CsvPreviewTable";

const EXAMPLE = `nome;tipo;latitude;longitude
Talhão 31;eucalipto;-21,3150;-45,1180
Talhão 31;eucalipto;-21,3150;-45,1140
Talhão 31;eucalipto;-21,3185;-45,1140
Reservatório Norte;reservatorio;-21,2950;-45,0920
...`;

interface CsvImportProps {
  readonly onClose: () => void;
}

async function createAreas(areas: readonly CsvArea[]): Promise<Map<string, ImportOutcome>> {
  // Independentes entre si: em paralelo, e a falha de uma não impede as outras
  const settled = await Promise.allSettled(
    areas.map((a) => (a.kind ? api.createPlot({ name: a.name, kind: a.kind, geometry: toPolygon(a) }) : Promise.reject(new Error("Tipo desconhecido")))),
  );
  return new Map(
    settled.map((r, i): [string, ImportOutcome] => [
      areas[i]?.name ?? "",
      r.status === "fulfilled" ? { ok: true } : { ok: false, message: r.reason instanceof Error ? r.reason.message : "Erro desconhecido" },
    ]),
  );
}

export function CsvImport({ onClose }: CsvImportProps) {
  const titleId = useId();
  const queryClient = useQueryClient();
  const [parsed, setParsed] = useState<CsvParseResult | null>(null);
  const importAreas = useMutation({
    mutationFn: createAreas,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["plots"] }),
  });

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    importAreas.reset();
    setParsed(file ? parseAreasCsv(await file.text()) : null);
  };

  const ready = parsed?.areas.filter((a) => a.errors.length === 0 && a.kind !== null) ?? [];
  const outcomes = importAreas.data ?? null;
  const createdCount = outcomes ? [...outcomes.values()].filter((o) => o.ok).length : 0;

  return (
    <section className="card import-card" aria-labelledby={titleId}>
      <div className="panel-head">
        <div>
          <h2 id={titleId}>Importar áreas (CSV)</h2>
          <p className="muted small">Uma linha por vértice, na ordem do contorno. Linhas com o mesmo nome formam uma área (mínimo de 3 vértices).</p>
        </div>
        <button type="button" className="btn btn--ghost btn--small" onClick={onClose}>
          Fechar
        </button>
      </div>

      <div className="import-grid">
        <div className="import-help">
          <p className="small">
            O arquivo precisa do cabeçalho <strong>nome, tipo, latitude, longitude</strong>. O tipo é <strong>eucalipto</strong> ou{" "}
            <strong>reservatorio</strong>. Aceita ponto e vírgula ou vírgula como separador e decimal com vírgula, como o Excel salva.
          </p>
          <pre className="code-sample" aria-label="Exemplo de arquivo">
            {EXAMPLE}
          </pre>
        </div>
        <label className="field">
          Arquivo CSV
          <input type="file" accept=".csv,text/csv" onChange={(e) => void handleFile(e)} />
        </label>
      </div>

      {parsed && parsed.errors.length > 0 && (
        <ul className="notice notice--bad" aria-label="Problemas no arquivo">
          {parsed.errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}

      {parsed && parsed.areas.length > 0 && (
        <>
          <CsvPreviewTable areas={parsed.areas} outcomes={outcomes} />
          <div className="form-actions">
            {!outcomes && (
              <button type="button" className="btn btn--primary" disabled={ready.length === 0 || importAreas.isPending} onClick={() => importAreas.mutate(ready)}>
                {importAreas.isPending ? "Cadastrando..." : `Cadastrar ${ready.length} ${ready.length === 1 ? "área" : "áreas"}`}
              </button>
            )}
            {outcomes && (
              <p role="status" className="small">
                {createdCount} de {outcomes.size} {outcomes.size === 1 ? "área cadastrada" : "áreas cadastradas"}. Elas já aparecem no mapa.
              </p>
            )}
            {parsed.areas.length > ready.length && !outcomes && (
              <span className="muted small">Áreas com erro ficam de fora: corrija o arquivo e escolha-o de novo.</span>
            )}
          </div>
        </>
      )}
    </section>
  );
}

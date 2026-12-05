import { useId, type SubmitEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api, type Plot } from "./api";
import { ANALYSIS_TYPE_BY_KIND } from "./kinds";

interface PlotUploadFormProps {
  readonly plot: Plot;
}

/** "Enviar imagem do mês": a foto do colega vira a leitura mensal desta área (o tipo é o da área). */
export function PlotUploadForm({ plot }: PlotUploadFormProps) {
  const queryClient = useQueryClient();
  const inputId = useId();
  const hintId = useId();
  const dateId = useId();
  const today = new Date().toLocaleDateString("en-CA");
  const upload = useMutation({
    mutationFn: api.createAnalysis,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["analyses"] }),
  });

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const image = data.get("image");
    if (!(image instanceof File) || image.size === 0) return;
    const takenAt = data.get("takenAt");
    upload.mutate({ type: ANALYSIS_TYPE_BY_KIND[plot.kind], image, plotId: plot.id, ...(typeof takenAt === "string" && takenAt ? { takenAt } : {}) });
    form.reset();
  };

  return (
    <form className="upload-inline" aria-label="Enviar imagem do mês" onSubmit={handleSubmit}>
      <label className="field" htmlFor={inputId}>
        Imagem do mês
      </label>
      <input id={inputId} name="image" type="file" accept="image/*" required aria-describedby={hintId} />
      <p id={hintId} className="muted small">
        A imagem precisa cobrir o retângulo da área, com o norte em cima, como na leitura por satélite. O tamanho do pixel sai das dimensões dela.
      </p>
      <label className="field" htmlFor={dateId}>
        Data da imagem <span className="muted small">(opcional; sem ela, a leitura fica no mês do envio)</span>
      </label>
      <input id={dateId} name="takenAt" type="date" max={today} />
      <button type="submit" className="btn btn--small" disabled={upload.isPending}>
        {upload.isPending ? "Enviando..." : "Enviar imagem do mês"}
      </button>
      {upload.isSuccess && (
        <p className="muted small" role="status">
          Imagem enviada. A leitura aparece em “Últimas análises” quando concluir.
        </p>
      )}
      {upload.error && (
        <p role="alert" className="error">
          Não foi possível enviar a imagem: {upload.error.message}
        </p>
      )}
    </form>
  );
}

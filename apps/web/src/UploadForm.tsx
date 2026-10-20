import type { SubmitEvent } from "react";

import type { AdapterInfo } from "./api";
import { typeLabel } from "./format";

interface UploadFormProps {
  readonly types: readonly AdapterInfo[];
  readonly onSubmit: (input: { type: string; image: File }) => void;
  readonly isPending: boolean;
  readonly error: Error | null;
}

export function UploadForm({ types, onSubmit, isPending, error }: UploadFormProps) {
  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const type = data.get("type");
    const image = data.get("image");
    if (typeof type !== "string" || !(image instanceof File) || image.size === 0) return;
    onSubmit({ type, image });
    form.reset();
  };

  return (
    <section className="card" aria-labelledby="upload-title">
      <div className="card-head">
        <h2 id="upload-title">Enviar imagem própria</h2>
        <p>Análise avulsa, sem vínculo com uma área.</p>
      </div>
      <form onSubmit={handleSubmit}>
        <div className="field-grid">
          <label className="field">
            Tipo
            <select name="type" required>
              {types.map((t) => (
                <option key={t.type} value={t.type}>
                  {typeLabel(t.type)}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Imagem
            <input name="image" type="file" accept="image/*" required />
          </label>
        </div>
        <div className="form-actions">
          <button type="submit" className="btn" disabled={isPending}>
            {isPending ? "Enviando..." : "Analisar imagem"}
          </button>
        </div>
        {error && (
          <p role="alert" className="error">
            Não foi possível enviar: {error.message}
          </p>
        )}
      </form>
    </section>
  );
}

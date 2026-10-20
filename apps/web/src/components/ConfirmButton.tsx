import { useState } from "react";

interface ConfirmButtonProps {
  readonly label: string;
  readonly question: string;
  readonly errorPrefix: string;
  readonly onConfirm: () => void;
  readonly isPending: boolean;
  readonly error: Error | null;
}

/** Ação destrutiva em dois passos, sem `confirm()` do browser. */
export function ConfirmButton({ label, question, errorPrefix, onConfirm, isPending, error }: ConfirmButtonProps) {
  const [isConfirming, setIsConfirming] = useState(false);

  return (
    <div className="confirm-button">
      {isConfirming ? (
        <div className="form-actions" role="group" aria-label={question}>
          <span className="small">{question}</span>
          <button type="button" className="btn btn--danger btn--small" onClick={onConfirm} disabled={isPending}>
            {isPending ? "Excluindo..." : "Confirmar exclusão"}
          </button>
          <button type="button" className="btn btn--small" onClick={() => setIsConfirming(false)} disabled={isPending}>
            Cancelar
          </button>
        </div>
      ) : (
        <button type="button" className="btn btn--ghost btn--danger btn--small" onClick={() => setIsConfirming(true)}>
          {label}
        </button>
      )}
      {error && (
        <p role="alert" className="error">
          {errorPrefix}: {error.message}
        </p>
      )}
    </div>
  );
}

// Demande de confirmation avant une action (supprimer une équipe, quitter un club...).
import { useState, type ReactNode } from "react";
import type { ApiCall } from "../shared/api";
import Modal from "./Modal";
import "./AccountPage.css";

export default function ConfirmModal<T>({
  title,
  confirmLabel,
  danger = true,
  run,
  onClose,
  onDone,
  children,
}: {
  title: string;
  confirmLabel: string;
  danger?: boolean;
  run: () => Promise<ApiCall<T>>;
  onClose: () => void;
  onDone: (data: T) => Promise<void>;
  children: ReactNode;
}) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function confirm() {
    setPending(true);
    setError("");
    const result = await run();
    if (result.ok) {
      await onDone(result.data);
      onClose();
      return;
    }
    setPending(false);
    setError(result.error ?? "L'opération a échoué. Réessayez.");
  }

  return (
    <Modal labelledBy="confirm-title" onClose={onClose} header={<h2 id="confirm-title" className="sb-display fs-4 m-0">{title}</h2>}>
      <div className="modal-body text-break">
        <p className="m-0">{children}</p>
        {error ? <p className="sb-account-result sb-account-result--error mt-3" role="alert">{error}</p> : null}
      </div>
      <div className="modal-footer border-0 pt-0">
        <button type="button" className="btn btn-outline-secondary rounded-pill px-3" disabled={pending} onClick={onClose}>Non</button>
        <button
          type="button"
          className={`btn rounded-pill px-3 ${danger ? "sb-btn-danger" : "btn-primary"}`}
          disabled={pending}
          onClick={confirm}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

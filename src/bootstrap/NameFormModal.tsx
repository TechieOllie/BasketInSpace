// Modale à un seul champ « nom » : créer ou renommer une équipe ou un poste.
import { useState, type FormEvent } from "react";
import type { ApiCall } from "../shared/api";
import Field from "./FormField";
import Modal from "./Modal";
import "./AuthPage.css";

export default function NameFormModal({
  title,
  label,
  defaultValue,
  submitLabel,
  save,
  onClose,
  onSaved,
}: {
  title: string;
  label: string;
  defaultValue?: string;
  submitLabel: string;
  save: (name: string) => Promise<ApiCall<unknown>>;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get("name"));
    setPending(true);
    setError("");
    const result = await save(name);
    if (result.ok) {
      await onSaved();
      onClose();
      return;
    }
    setPending(false);
    setError(result.error ?? "L'enregistrement a échoué. Réessayez.");
  }

  return (
    <Modal
      labelledBy="name-form-title"
      onClose={onClose}
      closeOnBackdrop={false}
      header={<h2 id="name-form-title" className="sb-display fs-4 m-0">{title}</h2>}
    >
      <form className="modal-body sb-auth-form d-grid gap-3" onSubmit={handleSubmit}>
        <Field idPrefix="name-form" label={label} name="name" defaultValue={defaultValue} required autoFocus />
        {error ? <p className="sb-auth-notice" role="alert">{error}</p> : null}
        <div className="d-flex flex-wrap justify-content-end gap-2">
          <button type="button" className="btn btn-outline-secondary rounded-pill px-4" onClick={onClose}>Fermer</button>
          <button type="submit" className="btn btn-primary rounded-pill px-4 sb-raised" disabled={pending}>
            {pending ? "Enregistrement..." : submitLabel}
          </button>
        </div>
      </form>
    </Modal>
  );
}

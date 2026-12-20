// Saisie, correction ou retrait du score d'un match terminé, par un admin (US-21).
import { useState, type FormEvent } from "react";
import { callApi } from "../shared/api";
import type { ClubMatch } from "../shared/clubs";
import Field from "./FormField";
import Modal from "./Modal";
import "./AuthPage.css";
import "./AccountPage.css";

export default function ScoreFormModal({
  match,
  onClose,
  onSaved,
}: {
  match: ClubMatch;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function save(score: [number, number] | null) {
    setPending(true);
    setError("");
    const result = await callApi("/api/admin/scores", "PATCH", { id: match.id, score });
    if (result.ok) {
      await onSaved();
      onClose();
      return;
    }
    setPending(false);
    setError(result.error ?? "Impossible d'enregistrer le score. Réessayez.");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void save([Number(form.get("home")), Number(form.get("away"))]);
  }

  const label = (club: string, team: string | null) => (team ? `${club} (${team})` : club);

  return (
    <Modal
      labelledBy="score-form-title"
      onClose={onClose}
      closeOnBackdrop={false}
      header={<h2 id="score-form-title" className="sb-display fs-4 m-0">Score du match</h2>}
    >
      <form className="modal-body sb-auth-form d-grid gap-3" onSubmit={handleSubmit}>
        <Field idPrefix="score" label={label(match.home, match.homeTeam)} name="home" type="number" min={0} max={999} defaultValue={match.score?.[0]} required autoFocus />
        <Field idPrefix="score" label={label(match.away ?? "Adversaire retiré", match.awayTeam)} name="away" type="number" min={0} max={999} defaultValue={match.score?.[1]} required />
        {error ? <p className="sb-auth-notice" role="alert">{error}</p> : null}
        <div className="d-flex flex-wrap justify-content-end gap-2">
          {match.score ? (
            <button type="button" className="btn sb-btn-danger-outline rounded-pill px-3 me-auto" disabled={pending} onClick={() => save(null)}>
              Retirer le score
            </button>
          ) : null}
          <button type="button" className="btn btn-outline-secondary rounded-pill px-4" onClick={onClose}>Fermer</button>
          <button type="submit" className="btn btn-primary rounded-pill px-4 sb-raised" disabled={pending}>
            {pending ? "Enregistrement..." : "Enregistrer"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

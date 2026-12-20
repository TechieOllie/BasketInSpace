// Coachs d'une équipe, choisis parmi les membres du club (US-31, #87).
import { useState, type FormEvent } from "react";
import { callApi } from "../shared/api";
import type { ClubMember, ClubTeam } from "../shared/clubs";
import Modal from "./Modal";
import "./AuthPage.css";

export default function CoachesModal({
  team,
  members,
  onClose,
  onSaved,
}: {
  team: ClubTeam;
  members: ClubMember[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [chosen, setChosen] = useState(() => new Set(team.coaches.map((coach) => coach.id)));
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  function toggle(id: number) {
    setChosen((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const result = await callApi("/api/clubs/coaches", "PUT", { teamId: team.id, userIds: [...chosen] });
    if (result.ok) {
      await onSaved();
      onClose();
      return;
    }
    setPending(false);
    setError(result.error ?? "Impossible d'enregistrer les coachs. Réessayez.");
  }

  return (
    <Modal
      labelledBy="coaches-title"
      onClose={onClose}
      closeOnBackdrop={false}
      header={<h2 id="coaches-title" className="sb-display fs-4 m-0">Coachs de {team.name}</h2>}
    >
      <form className="modal-body sb-auth-form d-grid gap-3" onSubmit={handleSubmit}>
        {members.length === 0 ? (
          <p className="m-0">Le club n'a pas encore de membres : un coach est choisi parmi eux.</p>
        ) : (
          <fieldset className="d-grid gap-2">
            <legend className="small text-body-secondary mb-2">
              Un membre peut coacher plusieurs équipes, et jouer dans l'une d'elles.
            </legend>
            {members.map((member) => (
              <label key={member.id} className="form-check d-flex align-items-center gap-2 m-0">
                <input
                  type="checkbox"
                  className="form-check-input m-0"
                  checked={chosen.has(member.id)}
                  onChange={() => toggle(member.id)}
                />
                <span className="text-break">
                  {member.pseudo}
                  {member.team ? <span className="small text-body-secondary"> · joue dans {member.team}</span> : null}
                </span>
              </label>
            ))}
          </fieldset>
        )}
        {error ? <p className="sb-auth-notice" role="alert">{error}</p> : null}
        <div className="d-flex flex-wrap justify-content-end gap-2">
          <button type="button" className="btn btn-outline-secondary rounded-pill px-4" onClick={onClose}>Fermer</button>
          <button type="submit" className="btn btn-primary rounded-pill px-4 sb-raised" disabled={pending || members.length === 0}>
            {pending ? "Enregistrement..." : "Enregistrer"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

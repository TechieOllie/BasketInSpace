// Équipes d'un club et leurs joueurs (US-25). Un admin peut les créer, les renommer
// et les supprimer (US-27) ; c'est l'API (requireAdmin) qui fait foi.
import { useCallback, useState, type FormEvent } from "react";
import { callApi } from "../shared/api";
import type { ClubDetail, ClubTeam } from "../shared/clubs";
import Field from "./FormField";
import Modal from "./Modal";
import "./AuthPage.css";

type Dialog = { kind: "create" } | { kind: "rename" | "delete"; team: ClubTeam } | null;

export default function TeamsPanel({
  club,
  admin,
  onChanged,
}: {
  club: ClubDetail;
  admin: boolean;
  onChanged: () => Promise<void>;
}) {
  const [dialog, setDialog] = useState<Dialog>(null);
  const close = useCallback(() => setDialog(null), []);

  return (
    <section className="sb-glass border sb-club-panel" aria-labelledby="equipes">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <h2 id="equipes" className="sb-display fs-5 m-0">Équipes ({club.teams.length})</h2>
        {admin ? (
          <button type="button" className="btn btn-primary btn-sm rounded-pill px-3" onClick={() => setDialog({ kind: "create" })}>
            Ajouter une équipe
          </button>
        ) : null}
      </div>

      {club.teams.length === 0 ? (
        <p className="text-body-secondary m-0">Ce club n'a pas encore d'équipe.</p>
      ) : (
        <ul className="sb-club-rows list-unstyled m-0">
          {club.teams.map((team) => (
            <li key={team.id}>
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                <h3 className="sb-club-team__name fs-6 fw-bold m-0">{team.name}</h3>
                {admin ? (
                  <div className="d-flex gap-2">
                    <button
                      type="button"
                      className="btn btn-outline-secondary btn-sm rounded-pill px-3"
                      aria-label={`Renommer l'équipe ${team.name}`}
                      onClick={() => setDialog({ kind: "rename", team })}
                    >
                      Renommer
                    </button>
                    <button
                      type="button"
                      className="btn sb-btn-danger-outline btn-sm rounded-pill px-3"
                      aria-label={`Supprimer l'équipe ${team.name}`}
                      onClick={() => setDialog({ kind: "delete", team })}
                    >
                      Supprimer
                    </button>
                  </div>
                ) : null}
              </div>
              {team.players.length === 0 ? (
                <p className="small text-body-secondary mt-1 mb-0">Aucun joueur pour le moment.</p>
              ) : (
                <ul className="list-unstyled mt-2 mb-0">
                  {team.players.map((player) => (
                    <li key={player.pseudo} className="sb-club-member d-flex justify-content-between gap-3 py-1">
                      <span>{player.pseudo}</span>
                      <span className="text-body-secondary">{player.position ?? "Sans poste"}</span>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}

      {dialog?.kind === "delete" ? (
        <DeleteTeamModal team={dialog.team} onClose={close} onDeleted={onChanged} />
      ) : dialog ? (
        <TeamFormModal
          clubId={club.id}
          team={dialog.kind === "rename" ? dialog.team : null}
          onClose={close}
          onSaved={onChanged}
        />
      ) : null}
    </section>
  );
}

function TeamFormModal({
  clubId,
  team,
  onClose,
  onSaved,
}: {
  clubId: number;
  /** L'équipe à renommer, ou null pour en créer une. */
  team: ClubTeam | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = new FormData(event.currentTarget).get("name");
    setPending(true);
    setError("");
    const result = await callApi(
      "/api/admin/teams",
      team ? "PATCH" : "POST",
      team ? { id: team.id, name } : { clubId, name },
    );
    if (result.ok) {
      await onSaved();
      onClose();
      return;
    }
    setPending(false);
    setError(result.error ?? "Impossible d'enregistrer l'équipe. Réessayez.");
  }

  return (
    <Modal
      labelledBy="team-form-title"
      onClose={onClose}
      closeOnBackdrop={false}
      header={<h2 id="team-form-title" className="sb-display fs-4 m-0">{team ? "Renommer l'équipe" : "Nouvelle équipe"}</h2>}
    >
      <form className="modal-body sb-auth-form d-grid gap-3" onSubmit={handleSubmit}>
        <Field idPrefix="team" label="Nom de l'équipe" name="name" defaultValue={team?.name} required autoFocus />
        {error ? <p className="sb-auth-notice" role="alert">{error}</p> : null}
        <div className="d-flex flex-wrap justify-content-end gap-2">
          <button type="button" className="btn btn-outline-secondary rounded-pill px-4" onClick={onClose}>Fermer</button>
          <button type="submit" className="btn btn-primary rounded-pill px-4 sb-raised" disabled={pending}>
            {pending ? "Enregistrement..." : team ? "Enregistrer" : "Créer l'équipe"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function DeleteTeamModal({
  team,
  onClose,
  onDeleted,
}: {
  team: ClubTeam;
  onClose: () => void;
  onDeleted: () => Promise<void>;
}) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function remove() {
    setPending(true);
    setError("");
    const result = await callApi("/api/admin/teams", "DELETE", { id: team.id });
    if (result.ok) {
      await onDeleted();
      onClose();
      return;
    }
    setPending(false);
    setError(result.error ?? "Impossible de supprimer l'équipe. Réessayez.");
  }

  return (
    <Modal
      labelledBy="team-delete-title"
      onClose={onClose}
      header={<h2 id="team-delete-title" className="sb-display fs-4 m-0">Supprimer l'équipe ?</h2>}
    >
      <div className="modal-body">
        <p className="sb-club-team__name m-0">
          L'équipe « {team.name} » sera supprimée.
          {team.players.length > 0 ? " Ses joueurs resteront membres du club." : null}
        </p>
        {error ? <p className="sb-clubs-error mt-3 mb-0" role="alert">{error}</p> : null}
      </div>
      <div className="modal-footer border-0 pt-0">
        <button type="button" className="btn btn-outline-secondary rounded-pill px-3" disabled={pending} onClick={onClose}>Non</button>
        <button type="button" className="btn sb-btn-danger rounded-pill px-3" disabled={pending} onClick={remove}>Oui, supprimer</button>
      </div>
    </Modal>
  );
}

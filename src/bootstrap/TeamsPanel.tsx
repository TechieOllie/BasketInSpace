// Équipes d'un club et leurs joueurs (US-25). Un membre du club peut en rejoindre une (US-26). Un admin peut les créer, les renommer
// et les supprimer (US-27) ; c'est l'API (requireAdmin) qui fait foi.
import { useCallback, useState } from "react";
import { callApi } from "../shared/api";
import type { ClubDetail, ClubTeam } from "../shared/clubs";
import { isAdmin, type User } from "../shared/types";
import ConfirmModal from "./ConfirmModal";
import NameFormModal from "./NameFormModal";
import "./AccountPage.css";

const URL = "/api/admin/teams";

type Dialog = { kind: "create" } | { kind: "rename" | "delete"; team: ClubTeam } | null;

export default function TeamsPanel({
  club,
  user,
  onChanged,
  onMembershipChange,
}: {
  club: ClubDetail;
  user: User | null;
  onChanged: () => Promise<void>;
  onMembershipChange: (user: User) => Promise<void>;
}) {
  const admin = isAdmin(user);
  const member = user?.clubId === club.id;
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [dialog, setDialog] = useState<Dialog>(null);
  const close = useCallback(() => setDialog(null), []);

  async function setTeam(teamId: number | null) {
    setPending(true);
    setError("");
    const result = await callApi<{ user: User }>("/api/account/team", "PATCH", { teamId });
    if (result.ok) await onMembershipChange(result.data.user);
    else setError(result.error ?? "Impossible de changer d'équipe. Réessayez.");
    setPending(false);
  }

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

      {error ? <p className="sb-account-result sb-account-result--error mb-3" role="alert">{error}</p> : null}

      {club.teams.length === 0 ? (
        <p className="text-body-secondary m-0">Ce club n'a pas encore d'équipe.</p>
      ) : (
        <ul className="sb-club-rows list-unstyled m-0">
          {club.teams.map((team) => (
            <li key={team.id}>
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                <h3 className="sb-club-team__name fs-6 fw-bold m-0">{team.name}</h3>
                <div className="d-flex flex-wrap gap-2">
                  {member ? (
                    <button
                      type="button"
                      className={`btn btn-sm rounded-pill px-3 ${user.equipeId === team.id ? "btn-outline-secondary" : "btn-primary"}`}
                      aria-label={`${user.equipeId === team.id ? "Quitter" : "Rejoindre"} l'équipe ${team.name}`}
                      disabled={pending}
                      onClick={() => setTeam(user.equipeId === team.id ? null : team.id)}
                    >
                      {user.equipeId === team.id ? "Quitter" : "Rejoindre"}
                    </button>
                  ) : null}
                  {admin ? (
                    <>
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
                    </>
                  ) : null}
                </div>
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

      {dialog?.kind === "create" ? (
        <NameFormModal
          title="Nouvelle équipe"
          label="Nom de l'équipe"
          submitLabel="Créer l'équipe"
          save={(name) => callApi(URL, "POST", { clubId: club.id, name })}
          onClose={close}
          onSaved={onChanged}
        />
      ) : dialog?.kind === "rename" ? (
        <NameFormModal
          title="Renommer l'équipe"
          label="Nom de l'équipe"
          defaultValue={dialog.team.name}
          submitLabel="Enregistrer"
          save={(name) => callApi(URL, "PATCH", { id: dialog.team.id, name })}
          onClose={close}
          onSaved={onChanged}
        />
      ) : dialog ? (
        <ConfirmModal
          title="Supprimer l'équipe ?"
          confirmLabel="Oui, supprimer"
          run={() => callApi(URL, "DELETE", { id: dialog.team.id })}
          onClose={close}
          onDone={onChanged}
        >
          L'équipe « {dialog.team.name} » sera supprimée. Ses matchs et ses
          entraînements restent au calendrier, sans équipe.
          {dialog.team.players.length > 0 ? " Ses joueurs resteront membres du club." : null}
        </ConfirmModal>
      ) : null}
    </section>
  );
}

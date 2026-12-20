// Équipes d'un club, leurs coachs et leurs joueurs (US-25). Un joueur peut quitter son équipe (US-26) ;
// son coach la compose (US-32, TeamRoster). Un propriétaire du club ou un admin les crée, les renomme,
// les supprime et choisit leurs coachs (US-27, US-31). C'est l'API qui fait foi.
import { useCallback, useState } from "react";
import { callApi } from "../shared/api";
import type { ClubDetail, ClubTeam, Position } from "../shared/clubs";
import { coaches, isAdmin, type User } from "../shared/types";
import { useApi } from "../shared/useApi";
import CoachesModal from "./CoachesModal";
import ConfirmModal from "./ConfirmModal";
import NameFormModal from "./NameFormModal";
import TeamRoster from "./TeamRoster";
import "./AccountPage.css";

const URL = "/api/clubs/teams";

type Dialog = { kind: "create" } | { kind: "rename" | "delete" | "coaches"; team: ClubTeam } | null;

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
  // Même règle que canManageClub côté serveur.
  const manager = isAdmin(user) || (user?.proprietaire === true && user.clubId === club.id);
  const canCompose = (team: ClubTeam) => isAdmin(user) || coaches(user, team.id);
  // La liste des postes ne sert qu'au coach.
  const positions = useApi<{ positions: Position[] }>(
    club.teams.some(canCompose) ? "/api/account/positions" : null,
    "Impossible de charger les postes. Rechargez la page.",
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [dialog, setDialog] = useState<Dialog>(null);
  const close = useCallback(() => setDialog(null), []);

  async function leaveTeam() {
    setPending(true);
    setError("");
    const result = await callApi<{ user: User }>("/api/account/team", "PATCH", { teamId: null });
    if (result.ok) await onMembershipChange(result.data.user);
    else setError(result.error ?? "Impossible de quitter l'équipe. Réessayez.");
    setPending(false);
  }

  // Le coach s'est ajouté à une équipe ou s'en est retiré : son profil change aussi.
  async function onRosterChanged(selfChanged: boolean) {
    if (!selfChanged) return onChanged();
    const result = await callApi<{ user: User | null }>("/api/auth/me", "GET");
    if (result.ok && result.data.user) await onMembershipChange(result.data.user);
    else await onChanged();
  }

  return (
    <section className="sb-glass border sb-club-panel" aria-labelledby="equipes">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <h2 id="equipes" className="sb-display fs-5 m-0">Équipes ({club.teams.length})</h2>
        {manager ? (
          <button type="button" className="btn btn-primary btn-sm rounded-pill px-3" onClick={() => setDialog({ kind: "create" })}>
            Ajouter une équipe
          </button>
        ) : null}
      </div>

      {error || positions.error ? (
        <p className="sb-account-result sb-account-result--error mb-3" role="alert">{error || positions.error}</p>
      ) : null}

      {club.teams.length === 0 ? (
        <p className="text-body-secondary m-0">Ce club n'a pas encore d'équipe.</p>
      ) : (
        <ul className="sb-club-rows list-unstyled m-0">
          {club.teams.map((team) => (
            <li key={team.id}>
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                <h3 className="sb-club-team__name fs-6 fw-bold m-0">{team.name}</h3>
                <div className="d-flex flex-wrap gap-2">
                  {user?.equipeId === team.id ? (
                    <button
                      type="button"
                      className="btn btn-outline-secondary btn-sm rounded-pill px-3"
                      aria-label={`Quitter l'équipe ${team.name}`}
                      disabled={pending}
                      onClick={leaveTeam}
                    >
                      Quitter
                    </button>
                  ) : null}
                  {manager ? (
                    <>
                      <button
                        type="button"
                        className="btn btn-outline-secondary btn-sm rounded-pill px-3"
                        aria-label={`Choisir les coachs de l'équipe ${team.name}`}
                        onClick={() => setDialog({ kind: "coaches", team })}
                      >
                        Coachs
                      </button>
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
              <p className="small mt-1 mb-0">
                {team.coaches.length > 0 ? (
                  <span className="sb-club-coach-tag">Coach : {team.coaches.map((coach) => coach.pseudo).join(", ")}</span>
                ) : (
                  <span className="text-body-secondary">
                    {team.players.length === 0 ? "Pas encore de coach ni de joueur." : "Pas encore de coach."}
                  </span>
                )}
              </p>
              {user && canCompose(team) ? (
                <TeamRoster
                  club={club}
                  team={team}
                  user={user}
                  positions={positions.data?.positions ?? null}
                  onChanged={onRosterChanged}
                />
              ) : team.players.length === 0 ? (
                team.coaches.length > 0 ? <p className="small text-body-secondary mt-1 mb-0">Aucun joueur pour le moment.</p> : null
              ) : (
                <ul className="list-unstyled mt-2 mb-0">
                  {team.players.map((player) => (
                    <li key={player.id} className="sb-club-member d-flex justify-content-between gap-3 py-1">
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

      {dialog?.kind === "coaches" ? (
        <CoachesModal team={dialog.team} members={club.members} onClose={close} onSaved={onChanged} />
      ) : dialog?.kind === "create" ? (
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
          {dialog.team.players.length > 0 ? " Ses joueurs resteront membres du club, sans poste." : null}
          {dialog.team.coaches.length > 0 ? " Ses coachs ne la coacheront plus." : null}
        </ConfirmModal>
      ) : null}
    </section>
  );
}

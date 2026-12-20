// Composition d'une équipe par son coach (US-32, #88) : ajouter un membre du club, le retirer,
// lui donner un poste. L'API (server/coach.ts) vérifie les mêmes règles.
import { useState, type FormEvent } from "react";
import { callApi } from "../shared/api";
import type { ClubDetail, ClubTeam, Position } from "../shared/clubs";
import { coaches, isAdmin, type User } from "../shared/types";

const URL = "/api/clubs/players";

export default function TeamRoster({
  club,
  team,
  user,
  positions,
  onChanged,
}: {
  club: ClubDetail;
  team: ClubTeam;
  user: User;
  /** null pendant le chargement de la liste des postes. */
  positions: Position[] | null;
  /** Après un changement ; selfChanged : le compte connecté a changé d'équipe. */
  onChanged: (selfChanged: boolean) => Promise<void>;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  // Un membre sans équipe, ou dans une autre équipe que ce coach entraîne.
  const candidates = club.members.filter(
    (member) => member.teamId !== team.id && (member.teamId === null || isAdmin(user) || coaches(user, member.teamId)),
  );

  async function save(userId: number, change: { teamId: number | null } | { positionId: number | null }) {
    setPending(true);
    setError("");
    const result = await callApi(URL, "PATCH", { userId, ...change });
    if (result.ok) await onChanged(userId === user.id && "teamId" in change);
    else setError(result.error ?? "Impossible d'enregistrer ce changement. Réessayez.");
    setPending(false);
  }

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const userId = Number(new FormData(form).get("userId"));
    form.reset();
    if (userId) void save(userId, { teamId: team.id });
  }

  return (
    <div className="mt-2">
      {error ? <p className="sb-account-result sb-account-result--error mb-2" role="alert">{error}</p> : null}
      {team.players.length === 0 ? (
        <p className="small text-body-secondary mb-2">Aucun joueur pour le moment.</p>
      ) : (
        <ul className="list-unstyled mb-2">
          {team.players.map((player) => (
            <li key={player.id} className="sb-roster-row">
              <span className="sb-club-member fw-bold">{player.pseudo}</span>
              <select
                className="form-select form-select-sm sb-roster-select"
                aria-label={`Poste de ${player.pseudo}`}
                disabled={pending || !positions}
                value={positions?.find((position) => position.name === player.position)?.id ?? ""}
                onChange={(e) => save(player.id, { positionId: e.target.value ? Number(e.target.value) : null })}
              >
                <option value="">Sans poste</option>
                {(positions ?? []).map((position) => (
                  <option key={position.id} value={position.id}>{position.name}</option>
                ))}
              </select>
              <button
                type="button"
                className="btn sb-btn-danger-outline btn-sm rounded-pill px-3"
                aria-label={`Retirer ${player.pseudo} de l'équipe ${team.name}`}
                disabled={pending}
                onClick={() => save(player.id, { teamId: null })}
              >
                Retirer
              </button>
            </li>
          ))}
        </ul>
      )}
      {candidates.length > 0 ? (
        <form className="d-flex flex-wrap gap-2" onSubmit={add}>
          <select
            name="userId"
            className="form-select form-select-sm sb-roster-select flex-grow-1"
            aria-label={`Membre à ajouter à l'équipe ${team.name}`}
            defaultValue=""
            required
          >
            <option value="" disabled>Ajouter un membre du club</option>
            {candidates.map((member) => (
              <option key={member.id} value={member.id}>
                {member.pseudo}{member.team ? ` (quitte ${member.team})` : ""}
              </option>
            ))}
          </select>
          <button type="submit" className="btn btn-primary btn-sm rounded-pill px-3" disabled={pending}>
            Ajouter
          </button>
        </form>
      ) : (
        <p className="small text-body-secondary m-0">Aucun autre membre du club à ajouter.</p>
      )}
    </div>
  );
}

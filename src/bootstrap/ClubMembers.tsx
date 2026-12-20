// Membres d'un club (US-23) avec leurs rôles (#87). Un admin y nomme les propriétaires (US-30).
import { useState } from "react";
import { callApi } from "../shared/api";
import type { ClubDetail, ClubMember } from "../shared/clubs";
import { isAdmin, type User } from "../shared/types";
import "./AccountPage.css";

export default function ClubMembers({
  club,
  user,
  onChanged,
}: {
  club: ClubDetail;
  user: User | null;
  onChanged: () => Promise<void>;
}) {
  const admin = isAdmin(user);
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [error, setError] = useState("");

  async function setOwner(member: ClubMember, owner: boolean) {
    setPendingId(member.id);
    setError("");
    const result = await callApi("/api/clubs/owners", "PATCH", { clubId: club.id, userId: member.id, owner });
    if (result.ok) await onChanged();
    else setError(result.error ?? "Impossible d'enregistrer ce changement. Réessayez.");
    setPendingId(null);
  }

  if (club.members.length === 0) return <p className="text-body-secondary m-0">Ce club n'a pas encore de membres.</p>;

  return (
    <>
      {error ? <p className="sb-account-result sb-account-result--error mb-3" role="alert">{error}</p> : null}
      <ul className="sb-club-rows list-unstyled m-0">
        {club.members.map((member) => (
          <li key={member.id} className="sb-club-member">
            <div className="d-flex align-items-center justify-content-between gap-3">
              <span className="d-flex flex-column">
                <span className="fw-bold">{member.pseudo}</span>
                {member.team ? <span className="small text-body-secondary">{member.team}</span> : null}
              </span>
              <span className="text-body-secondary text-end">{member.position ?? "Sans poste"}</span>
            </div>
            {member.owner || member.coaching.length > 0 ? (
              <p className="d-flex flex-wrap gap-2 small mt-1 mb-0">
                {member.owner ? <span className="sb-role-tag">Propriétaire</span> : null}
                {member.coaching.length > 0 ? (
                  <span className="sb-club-coach-tag">Coach : {member.coaching.join(", ")}</span>
                ) : null}
              </p>
            ) : null}
            {admin ? (
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm rounded-pill px-3 mt-2"
                disabled={pendingId === member.id}
                onClick={() => setOwner(member, !member.owner)}
              >
                {member.owner ? "Retirer la propriété" : "Nommer propriétaire"}
              </button>
            ) : null}
          </li>
        ))}
      </ul>
    </>
  );
}

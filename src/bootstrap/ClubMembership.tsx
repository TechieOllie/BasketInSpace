// Rejoindre ou quitter un club depuis sa page (US-26).
import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import { callApi } from "../shared/api";
import type { ClubDetail } from "../shared/clubs";
import type { User } from "../shared/types";
import ConfirmModal from "./ConfirmModal";
import "./AccountPage.css";

export default function ClubMembership({
  club,
  user,
  onChanged,
}: {
  club: ClubDetail;
  user: User | null;
  onChanged: (user: User) => Promise<void>;
}) {
  // Fixé à l'ouverture : le texte ne doit pas changer pendant la mise à jour du profil.
  const [confirming, setConfirming] = useState<"leave" | "switch" | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const close = useCallback(() => setConfirming(null), []);

  if (!user) {
    return <Link to="/connexion" className="btn btn-primary rounded-pill px-4 sb-raised">Se connecter pour rejoindre ce club</Link>;
  }

  // Un arbitre est neutre (#91) : l'API refuse aussi qu'il rejoigne un club.
  if (user.role === "ARBITRE") {
    return <span className="text-body-secondary">En tant qu'arbitre, vous n'appartenez à aucun club.</span>;
  }

  const member = user.clubId === club.id;
  const setClub = (clubId: number | null) => callApi<{ user: User }>("/api/account/club", "PATCH", { clubId });

  async function join() {
    setPending(true);
    setError("");
    const result = await setClub(club.id);
    if (result.ok) await onChanged(result.data.user);
    else setError(result.error ?? "Impossible de rejoindre ce club. Réessayez.");
    setPending(false);
  }

  return (
    <div className="d-flex flex-wrap align-items-center gap-3">
      {member ? (
        <>
          <span className="sb-role-tag">Vous êtes membre de ce club</span>
          <button type="button" className="btn sb-btn-danger-outline rounded-pill px-3" onClick={() => setConfirming("leave")}>
            Quitter le club
          </button>
        </>
      ) : (
        <button
          type="button"
          className="btn btn-primary rounded-pill px-4 sb-raised"
          disabled={pending}
          // Changer de club fait quitter le précédent : on prévient d'abord.
          onClick={user.clubId === null ? join : () => setConfirming("switch")}
        >
          {pending ? "Un instant..." : "Rejoindre ce club"}
        </button>
      )}
      {error ? <p className="sb-account-result sb-account-result--error" role="alert">{error}</p> : null}

      {confirming ? (
        <ConfirmModal
          title={confirming === "leave" ? "Quitter le club ?" : "Changer de club ?"}
          confirmLabel={confirming === "leave" ? "Oui, quitter" : "Oui, changer"}
          danger={confirming === "leave"}
          run={() => setClub(confirming === "leave" ? null : club.id)}
          onClose={close}
          onDone={(data) => onChanged(data.user)}
        >
          {confirming === "leave"
            ? `Vous ne serez plus membre de ${club.name}, ni de votre équipe si vous en avez une.`
            : `On n'appartient qu'à un seul club : en rejoignant ${club.name}, vous quittez votre club actuel et son équipe.`}
        </ConfirmModal>
      ) : null}
    </div>
  );
}

// Détails d'un événement (US-15), place de spectateur pour un match (US-18, US-19, US-36), inscription à un
// entraînement de son équipe et liste des inscrits pour le coach (US-34, #89), actions des admins (US-17).
import { useState } from "react";
import { Link } from "react-router-dom";
import { callApi } from "../shared/api";
import { EVENT_TYPES, type Club, type ClubEvent } from "../shared/events";
import { coaches, isAdmin, type User } from "../shared/types";
import { formatLongDate, formatTime, hasStarted } from "../shared/calendarUtils";
import { participation } from "../shared/participation";
import Modal from "./Modal";
import "./AccountPage.css";

type Notice = { kind: "success" | "error"; text: string } | null;

export default function EventModal({
  event,
  clubs,
  user,
  onClose,
  onChanged,
  onEdit,
}: {
  event: ClubEvent;
  clubs: Club[];
  user: User | null;
  onClose: () => void;
  /** Recharge les événements après une réservation, une annulation ou une suppression. */
  onChanged: () => Promise<void>;
  onEdit?: (event: ClubEvent) => void;
}) {
  const [notice, setNotice] = useState<Notice>(null);
  const [pending, setPending] = useState(false);
  const [confirming, setConfirming] = useState<"cancel" | "delete" | null>(null);

  const eventClubs = event.clubIds.flatMap((id, index) => {
    const club = clubs.find((item) => item.id === id);
    return club ? [{ ...club, team: event.teams[index] ?? null }] : [];
  });
  const full = event.spotsLeft === 0;
  const past = hasStarted(event);
  const booked = event.capacity - event.spotsLeft;
  const sameDay = event.start.slice(0, 10) === event.end.slice(0, 10);
  const training = event.type === "training";
  const access = participation(user, event);

  function askConfirmation(action: "cancel" | "delete") {
    setNotice(null);
    setConfirming(action);
  }

  async function setReserved(reserve: boolean) {
    setPending(true);
    setNotice(null);
    const result = await callApi("/api/reservations", reserve ? "POST" : "DELETE", { id: event.id });
    // Même en cas d'échec : l'événement a pu devenir complet entre-temps.
    await onChanged();
    setPending(false);
    setConfirming(null);
    setNotice(
      result.ok
        ? {
          kind: "success",
          text: training
            ? reserve ? "Inscription confirmée. Votre coach sait que vous venez." : "Inscription annulée."
            : reserve ? "Place de spectateur réservée. À bientôt dans les tribunes !" : "Place de spectateur annulée.",
        }
        : { kind: "error", text: result.error ?? "L'opération a échoué. Réessayez." },
    );
  }

  async function remove() {
    setPending(true);
    setNotice(null);
    const result = await callApi("/api/events", "DELETE", { id: event.id });
    if (result.ok) {
      onClose();
      await onChanged();
      return;
    }
    setPending(false);
    setConfirming(null);
    setNotice({ kind: "error", text: result.error ?? "Impossible de supprimer l'événement." });
  }

  return (
    <Modal
      labelledBy="event-title"
      onClose={onClose}
      header={
        <span className={`sb-badge sb-ev--${event.type}`}>
          <span className="sb-ev-dot" />
          {EVENT_TYPES[event.type]}
        </span>
      }
    >
      <div className="modal-body">
        <h2 id="event-title" className="sb-display fs-4 mb-4">{event.title}</h2>
        <dl className="sb-modal-info m-0">
          <dt>Date</dt>
          <dd>{formatLongDate(event.start.slice(0, 10))}</dd>
          <dt>Heure</dt>
          <dd>
            {formatTime(event.start)} – {sameDay ? "" : `${formatLongDate(event.end.slice(0, 10))}, `}
            {formatTime(event.end)}
          </dd>
          <dt>Lieu</dt>
          <dd>
            {event.venue.name}
            <span className="d-block fw-normal text-body-secondary">
              {event.venue.planet}, district {event.venue.district}
            </span>
          </dd>
          <dt>{eventClubs.length > 1 ? "Clubs" : "Club"}</dt>
          <dd>
            {/* Chaque club mène à sa page (US-22, #66). La modale se ferme : depuis la page
                d'un club, le lien vers l'adversaire garde la même page affichée. */}
            {eventClubs.map((club, index) => (
              <span key={club.id}>
                {index > 0 ? " vs " : null}
                <Link className="sb-modal-link" to={`/clubs/${club.id}`} onClick={onClose}>{club.name}</Link>
                {club.team ? <span className="fw-normal text-body-secondary"> ({club.team.name})</span> : null}
              </span>
            ))}
          </dd>
          <dt>{training ? "Places" : "Places de spectateur"}</dt>
          <dd>
            {full ? (
              <span className="sb-accent-text">Complet</span>
            ) : (
              `${event.spotsLeft} restante${event.spotsLeft > 1 ? "s" : ""}`
            )}
            <span className="fw-normal text-body-secondary"> sur {event.capacity}</span>
          </dd>
          {event.type === "match" ? (
            <>
              <dt>Arbitre</dt>
              <dd>{event.referee?.pseudo ?? <span className="fw-normal text-body-secondary">Aucun arbitre désigné</span>}</dd>
            </>
          ) : null}
          {event.signups ? (
            <>
              <dt>Inscrits</dt>
              <dd>
                {event.signups.length === 0
                  ? <span className="fw-normal text-body-secondary">Personne pour l'instant</span>
                  : event.signups.join(", ")}
              </dd>
            </>
          ) : null}
        </dl>
        {event.description && <p className="mt-3 mb-0 text-body-secondary">{event.description}</p>}
        <p
          className={`sb-event-notice sb-event-notice--${notice?.kind ?? "none"} ${notice ? "mt-3" : ""} mb-0`}
          role="status"
          aria-live="polite"
        >
          {notice?.text}
        </p>
      </div>

      <div className="modal-footer border-0 pt-0">
        {confirming ? (
          <>
            <p className="m-0 me-auto small">
              {confirming === "cancel"
                ? training ? "Annuler votre inscription ?" : "Annuler votre place de spectateur ?"
                : booked > 0
                  ? `Supprimer l'événement et ses ${booked} ${training ? "inscription" : "réservation"}(s) ?`
                  : "Supprimer cet événement ?"}
            </p>
            <button type="button" className="btn btn-outline-secondary rounded-pill px-3" disabled={pending} onClick={() => setConfirming(null)}>
              Non
            </button>
            <button
              type="button"
              className="btn sb-btn-danger rounded-pill px-3"
              disabled={pending}
              onClick={() => (confirming === "cancel" ? setReserved(false) : remove())}
            >
              {confirming === "cancel" ? "Oui, annuler" : "Oui, supprimer"}
            </button>
          </>
        ) : (
          <>
            {onEdit && (isAdmin(user) || event.teams.some((team) => coaches(user, team?.id))) ? (
              <div className="d-flex gap-2 me-auto">
                <button type="button" className="btn btn-outline-secondary rounded-pill px-3" disabled={pending} onClick={() => onEdit(event)}>
                  Modifier
                </button>
                <button type="button" className="btn sb-btn-danger-outline rounded-pill px-3" disabled={pending} onClick={() => askConfirmation("delete")}>
                  Supprimer
                </button>
              </div>
            ) : null}
            {past ? (
              <span className="text-body-secondary">
                {event.reserved
                  ? training ? "Vous étiez inscrit" : "Vous aviez une place de spectateur"
                  : access.kind === "playing" ? "Votre équipe a joué ce match"
                    : access.kind === "refereeing" ? "Vous avez arbitré ce match" : training ? "Inscriptions closes" : "Réservations closes"}
              </span>
            ) : event.reserved ? (
              <button key="cancel" type="button" className="btn sb-btn-danger-outline rounded-pill px-3" disabled={pending} onClick={() => askConfirmation("cancel")}>
                {training ? "Me désinscrire" : "Annuler ma place"}
              </button>
            ) : access.kind === "playing" || access.kind === "refereeing" ? (
              <span className="fw-bold sb-accent-text">
                {access.kind === "playing" ? "Vous jouez ce match" : "Vous arbitrez ce match"}
              </span>
            ) : access.kind === "closed" ? (
              <span className="text-body-secondary">{access.reason}</span>
            ) : full ? (
              <button type="button" className="btn btn-outline-secondary rounded-pill px-4" disabled>
                Complet
              </button>
            ) : user ? (
              <button key="book" type="button" className="btn btn-primary rounded-pill px-4 sb-raised" disabled={pending} onClick={() => setReserved(true)}>
                {pending ? "Enregistrement..." : training ? "M'inscrire" : "Réserver une place de spectateur"}
              </button>
            ) : (
              // US-04 : sans utilisateur connecté, réserver renvoie vers /connexion.
              <Link to="/connexion" className="btn btn-primary rounded-pill px-4 sb-raised">
                {training ? "Se connecter pour s'inscrire" : "Se connecter pour réserver"}
              </Link>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}

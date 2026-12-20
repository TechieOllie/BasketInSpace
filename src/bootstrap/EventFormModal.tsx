// Création et modification d'un événement par un admin (US-17, #54), ou par un coach pour ses
// équipes (US-33, #88) : il choisit alors l'une d'elles, et l'adversaire pour un match.
import { useState, type FormEvent } from "react";
import { callApi } from "../shared/api";
import { EVENT_TYPES, type Club, type ClubEvent, type EventType, type Team, type Venue } from "../shared/events";
import { coaches, isAdmin, type User } from "../shared/types";
import Field from "./FormField";
import Modal from "./Modal";
import "./AuthPage.css";

const NEW_VENUE = "new";

export default function EventFormModal({
  event,
  user,
  defaultDay,
  clubs,
  teams,
  venues,
  onClose,
  onSaved,
}: {
  /** L'événement à modifier, ou null pour en créer un. */
  event: ClubEvent | null;
  user: User | null;
  /** Jour proposé pour un nouvel événement ("AAAA-MM-JJ"). */
  defaultDay: string;
  clubs: Club[];
  teams: Team[];
  venues: Venue[];
  onClose: () => void;
  onSaved: (id: number) => Promise<void>;
}) {
  const admin = isAdmin(user);
  // Un coach place une de ses équipes à domicile ; en modification, l'équipe déjà choisie reste proposée.
  const homeTeams = admin ? teams : teams.filter((team) => coaches(user, team.id) || team.id === event?.teams[0]?.id);
  const [type, setType] = useState<EventType>(event?.type ?? "training");
  const [home, setHome] = useState(() =>
    !event && !admin && homeTeams.length === 1 ? `team:${homeTeams[0].id}` : initialSide(event, 0));
  const [away, setAway] = useState(() => initialSide(event, 1));
  const [venue, setVenue] = useState(String(event?.venue.id ?? (venues.length === 0 ? NEW_VENUE : "")));
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isMatch = type === "match";
  const homeSide = readSide(home, teams, isMatch);
  const awaySide = isMatch ? readSide(away, teams, true) : null;
  // Les deux équipes d'un match viennent de clubs différents.
  const sameClub = homeSide !== null && homeSide.clubId === awaySide?.clubId;

  async function handleSubmit(submitEvent: FormEvent<HTMLFormElement>) {
    submitEvent.preventDefault();
    if (!homeSide || (isMatch && (!awaySide || sameClub))) return;
    const sides = awaySide ? [homeSide, awaySide] : [homeSide];
    const form = new FormData(submitEvent.currentTarget);
    // Les champs datetime-local sont en heure locale ; l'API attend de l'UTC.
    const start = new Date(String(form.get("start")));
    const end = new Date(String(form.get("end")));
    if (end <= start) {
      setError("La fin doit être après le début.");
      return;
    }

    setIsSubmitting(true);
    setError("");
    const result = await callApi<{ id: number }>("/api/events", event ? "PATCH" : "POST", {
      id: event?.id,
      type,
      title: form.get("title"),
      description: form.get("description"),
      start: start.toISOString(),
      end: end.toISOString(),
      capacity: Number(form.get("capacity")),
      clubIds: sides.map((side) => side.clubId),
      teamIds: sides.map((side) => side.teamId),
      ...(venue === NEW_VENUE
        ? { newVenue: { name: form.get("venueName"), planet: form.get("venuePlanet"), district: form.get("venueDistrict") } }
        : { venueId: Number(venue) }),
    });

    if (result.ok) {
      await onSaved(result.data.id);
      return;
    }
    setIsSubmitting(false);
    setError(result.error ?? "Impossible d'enregistrer l'événement. Réessayez.");
  }

  return (
    <Modal
      labelledBy="event-form-title"
      onClose={onClose}
      closeOnBackdrop={false}
      header={
        <h2 id="event-form-title" className="sb-display fs-4 m-0">
          {event ? "Modifier l'événement" : "Nouvel événement"}
        </h2>
      }
    >
      <form className="modal-body sb-auth-form d-grid gap-3" onSubmit={handleSubmit}>
        <div className="sb-segmented d-inline-flex border" role="group" aria-label="Type d'événement">
          {(Object.keys(EVENT_TYPES) as EventType[]).map((t) => (
            <button key={t} type="button" className={`sb-pill ${type === t ? "active" : ""}`} aria-pressed={type === t} onClick={() => setType(t)}>
              {EVENT_TYPES[t]}
            </button>
          ))}
        </div>

        <Field
          idPrefix="event"
          label={isMatch ? "Titre (facultatif : « club A vs club B » sinon)" : "Titre"}
          name="title"
          defaultValue={event?.title}
          required={!isMatch}
        />

        <div className="d-grid gap-3">
          <SideSelect
            label={isMatch ? "Équipe à domicile" : admin ? "Club ou équipe" : "Équipe"}
            id="event-home"
            clubs={admin ? clubs : clubs.filter((club) => homeTeams.some((team) => team.clubId === club.id))}
            teams={homeTeams}
            wholeClub={!isMatch && admin}
            value={homeSide ? home : ""}
            onChange={setHome}
          />
          {isMatch ? (
            <SideSelect
              label="Équipe visiteuse"
              id="event-away"
              clubs={clubs.filter((club) => club.id !== homeSide?.clubId)}
              teams={teams}
              wholeClub={false}
              value={awaySide && !sameClub ? away : ""}
              onChange={setAway}
            />
          ) : null}
        </div>
        {isMatch && new Set(teams.map((team) => team.clubId)).size < 2 ? (
          <p className="sb-auth-notice m-0">
            Un match oppose les équipes de deux clubs. Ajoutez d'abord leurs équipes depuis la page de chaque club.
          </p>
        ) : null}

        <div className="sb-auth-row">
          <Field idPrefix="event" label="Début" name="start" type="datetime-local" defaultValue={event?.start ?? `${defaultDay}T18:00`} required />
          <Field idPrefix="event" label="Fin" name="end" type="datetime-local" defaultValue={event?.end ?? `${defaultDay}T19:30`} required />
        </div>

        <div className="sb-auth-row">
          <div className="sb-auth-field">
            <label htmlFor="event-venue">Lieu</label>
            <select id="event-venue" className="form-control form-select" value={venue} onChange={(e) => setVenue(e.target.value)} required>
              <option value="" disabled>Choisir un lieu</option>
              {venues.map((v) => (
                <option key={v.id} value={v.id}>{v.name} ({v.planet})</option>
              ))}
              <option value={NEW_VENUE}>+ Ajouter un lieu</option>
            </select>
          </div>
          <Field idPrefix="event" label={isMatch ? "Places de spectateur" : "Joueurs maximum"} name="capacity" type="number" min={1} max={100000} defaultValue={event?.capacity ?? 12} required />
        </div>

        {venue === NEW_VENUE ? (
          <>
            <Field idPrefix="event" label="Nom du nouveau lieu" name="venueName" required />
            <div className="sb-auth-row">
              <Field idPrefix="event" label="Planète" name="venuePlanet" required />
              <Field idPrefix="event" label="District" name="venueDistrict" required />
            </div>
          </>
        ) : null}

        <div className="sb-auth-field">
          <label htmlFor="event-description">Description (facultatif)</label>
          <textarea id="event-description" name="description" className="form-control" rows={2} maxLength={1000} defaultValue={event?.description ?? ""} />
        </div>

        {error ? <p className="sb-auth-notice" role="alert">{error}</p> : null}
        <div className="d-flex flex-wrap justify-content-end gap-2">
          <button type="button" className="btn btn-outline-secondary rounded-pill px-4" onClick={onClose}>Fermer</button>
          <button type="submit" className="btn btn-primary rounded-pill px-4 sb-raised" disabled={isSubmitting}>
            {isSubmitting ? "Enregistrement..." : event ? "Enregistrer" : "Créer l'événement"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

interface Side {
  clubId: number;
  /** null : tout le club (entraînement seulement). */
  teamId: number | null;
}

// Valeur d'un choix de la liste : "club:1" (tout le club) ou "team:3".
function initialSide(event: ClubEvent | null, index: number): string {
  const team = event?.teams[index];
  if (team) return `team:${team.id}`;
  const clubId = event?.clubIds[index];
  return clubId === undefined ? "" : `club:${clubId}`;
}

/** null si rien n'est choisi, ou si le choix ne convient pas (un match demande une équipe). */
function readSide(value: string, teams: Team[], teamRequired: boolean): Side | null {
  const [kind, id] = value.split(":");
  if (kind === "team") {
    const team = teams.find((item) => item.id === Number(id));
    return team ? { clubId: team.clubId, teamId: team.id } : null;
  }
  return kind === "club" && !teamRequired ? { clubId: Number(id), teamId: null } : null;
}

/** Les équipes, rangées par club. */
function SideSelect({
  label,
  id,
  clubs,
  teams,
  wholeClub,
  value,
  onChange,
}: {
  label: string;
  id: string;
  clubs: Club[];
  teams: Team[];
  /** Propose aussi « Tout le club ». */
  wholeClub: boolean;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="sb-auth-field">
      <label htmlFor={id}>{label}</label>
      <select id={id} className="form-control form-select" value={value} onChange={(e) => onChange(e.target.value)} required>
        <option value="" disabled>{wholeClub ? "Choisir un club ou une équipe" : "Choisir une équipe"}</option>
        {clubs.map((club) => {
          const clubTeams = teams.filter((team) => team.clubId === club.id);
          if (!wholeClub && clubTeams.length === 0) return null;
          return (
            <optgroup key={club.id} label={club.name}>
              {wholeClub ? <option value={`club:${club.id}`}>{club.name} (tout le club)</option> : null}
              {clubTeams.map((team) => (
                <option key={team.id} value={`team:${team.id}`}>{team.name} ({club.name})</option>
              ))}
            </optgroup>
          );
        })}
      </select>
    </div>
  );
}

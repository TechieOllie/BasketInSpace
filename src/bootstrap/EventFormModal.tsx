// Création et modification d'un événement par un admin (US-17, #54).
import { useState, type FormEvent } from "react";
import { callApi } from "../shared/api";
import { EVENT_TYPES, type Club, type ClubEvent, type EventType, type Venue } from "../shared/events";
import Field from "./FormField";
import Modal from "./Modal";
import "./AuthPage.css";

const NEW_VENUE = "new";

export default function EventFormModal({
  event,
  defaultDay,
  clubs,
  venues,
  onClose,
  onSaved,
}: {
  /** L'événement à modifier, ou null pour en créer un. */
  event: ClubEvent | null;
  /** Jour proposé pour un nouvel événement ("AAAA-MM-JJ"). */
  defaultDay: string;
  clubs: Club[];
  venues: Venue[];
  onClose: () => void;
  onSaved: (id: number) => Promise<void>;
}) {
  const [type, setType] = useState<EventType>(event?.type ?? "training");
  const [homeClub, setHomeClub] = useState(String(event?.clubIds[0] ?? ""));
  const [awayClub, setAwayClub] = useState(String(event?.clubIds[1] ?? ""));
  const [venue, setVenue] = useState(String(event?.venue.id ?? (venues.length === 0 ? NEW_VENUE : "")));
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isMatch = type === "match";

  async function handleSubmit(submitEvent: FormEvent<HTMLFormElement>) {
    submitEvent.preventDefault();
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
    const result = await callApi<{ id: number }>("/api/admin/events", event ? "PATCH" : "POST", {
      id: event?.id,
      type,
      title: form.get("title"),
      description: form.get("description"),
      start: start.toISOString(),
      end: end.toISOString(),
      capacity: Number(form.get("capacity")),
      clubIds: (isMatch ? [homeClub, awayClub] : [homeClub]).map(Number),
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
          label={isMatch ? "Titre (facultatif : « équipe A vs équipe B » sinon)" : "Titre"}
          name="title"
          defaultValue={event?.title}
          required={!isMatch}
        />

        <div className={isMatch ? "sb-auth-row" : ""}>
          <ClubSelect label={isMatch ? "Équipe à domicile" : "Équipe"} id="event-home" clubs={clubs} value={homeClub} onChange={setHomeClub} />
          {isMatch ? (
            <ClubSelect
              label="Équipe visiteuse"
              id="event-away"
              clubs={clubs.filter((club) => String(club.id) !== homeClub)}
              value={awayClub === homeClub ? "" : awayClub}
              onChange={setAwayClub}
            />
          ) : null}
        </div>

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
          <Field idPrefix="event" label="Capacité" name="capacity" type="number" min={1} max={100000} defaultValue={event?.capacity ?? 12} required />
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

function ClubSelect({
  label,
  id,
  clubs,
  value,
  onChange,
}: {
  label: string;
  id: string;
  clubs: Club[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="sb-auth-field">
      <label htmlFor={id}>{label}</label>
      <select id={id} className="form-control form-select" value={value} onChange={(e) => onChange(e.target.value)} required>
        <option value="" disabled>Choisir une équipe</option>
        {clubs.map((club) => (
          <option key={club.id} value={club.id}>{club.name}</option>
        ))}
      </select>
    </div>
  );
}

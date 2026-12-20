// Réservations (US-18, US-19, fin de US-04) : les matchs de mon équipe (US-35), mes inscriptions
// et réservations, puis les entraînements et les matchs qui me sont ouverts (US-34, #89).
import { useCallback, useMemo, useState, type ReactNode } from "react";
import { groupByDay, hasStarted } from "../shared/calendarUtils";
import StarSky from "../shared/StarSky";
import type { ClubEvent } from "../shared/events";
import { participation } from "../shared/participation";
import { isReferee, type User } from "../shared/types";
import { useEvents } from "../shared/useEvents";
import EventList from "./EventList";
import EventModal from "./EventModal";
import Footer from "./Footer";
import Navbar from "./Navbar";
import "./CalendarPage.css";

export default function ReservationPage({ user, onLogout }: { user: User; onLogout?: () => void }) {
  // À venir + mes réservations passées : pas tout l'historique du calendrier.
  const { data, error, reload } = useEvents("?scope=reservation");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const closeModal = useCallback(() => setSelectedId(null), []);
  const select = (event: ClubEvent) => setSelectedId(event.id);
  const selected = data?.events.find((event) => event.id === selectedId);

  const groups = useMemo(() => {
    const events = data?.events ?? [];
    const upcoming = events.filter((event) => !hasStarted(event));
    const access = (event: ClubEvent) => participation(user, event).kind;
    return {
      playing: groupByDay(upcoming.filter((event) => access(event) === "playing")),
      refereeing: groupByDay(upcoming.filter((event) => access(event) === "refereeing")),
      mine: groupByDay(upcoming.filter((event) => event.reserved)),
      // Les entraînements des autres équipes et des autres clubs ne sont pas proposés.
      open: groupByDay(upcoming.filter((event) => !event.reserved && access(event) === "open")),
      past: groupByDay(events.filter((event) => event.reserved && hasStarted(event))),
    };
  }, [data, user]);

  return (
    <div className="sb-page d-flex flex-column min-vh-100">
      <StarSky />
      <Navbar user={user} onLogout={onLogout} />
      <main className="container py-5">
        <header className="mb-4 mb-lg-5">
          <h1 className="sb-display sb-title sb-title-3d sb-title--long mb-3">Réservations</h1>
          <p className="fs-5 text-body-secondary m-0 sb-cal-lead">
            Retrouvez les matchs de votre équipe et vos inscriptions, et choisissez votre prochain
            entraînement ou le prochain match où vous serez spectateur.
          </p>
        </header>

        {error ? <p className="sb-event-notice sb-event-notice--error" role="alert">{error}</p> : null}
        {data ? (
          <div className="d-grid gap-4">
            {isReferee(user) ? (
              <Panel id="mes-arbitrages" title="Matchs que j'arbitre">
                <EventList eventsByDay={groups.refereeing} onSelect={select} user={user} emptyText="Aucun match à arbitrer pour le moment." />
              </Panel>
            ) : null}
            {user.equipeId !== null ? (
              <Panel id="mes-matchs" title="Mes prochains matchs">
                <EventList eventsByDay={groups.playing} onSelect={select} user={user} emptyText="Votre équipe n'a pas de match à venir." />
              </Panel>
            ) : null}
            <Panel id="mes-reservations" title="Mes inscriptions et réservations">
              <EventList eventsByDay={groups.mine} onSelect={select} user={user} emptyText="Vous n'avez aucune inscription ni réservation à venir." />
            </Panel>
            <Panel id="a-reserver" title="Entraînements et matchs ouverts">
              <EventList eventsByDay={groups.open} onSelect={select} user={user} emptyText="Aucun autre événement ouvert à venir." />
            </Panel>
            {groups.past.size > 0 ? (
              <Panel id="passees" title="Inscriptions et réservations passées">
                <EventList eventsByDay={groups.past} onSelect={select} />
              </Panel>
            ) : null}
          </div>
        ) : error ? null : (
          <p className="text-body-secondary">Chargement des événements...</p>
        )}
      </main>
      <Footer />

      {selected && data ? (
        <EventModal key={selected.id} event={selected} clubs={data.clubs} user={user} onClose={closeModal} onChanged={reload} />
      ) : null}
    </div>
  );
}

function Panel({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="sb-glass sb-cal-panel border p-3 p-md-4" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="sb-display fs-5 mb-4">{title}</h2>
      {children}
    </section>
  );
}

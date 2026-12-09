// Réservations (US-18, US-19, fin de US-04) : mes réservations, puis les événements à réserver.
import { useCallback, useMemo, useState, type ReactNode } from "react";
import { groupByDay, hasStarted } from "../shared/calendarUtils";
import StarSky from "../shared/StarSky";
import type { ClubEvent } from "../shared/events";
import type { User } from "../shared/types";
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
    return {
      mine: groupByDay(upcoming.filter((event) => event.reserved)),
      open: groupByDay(upcoming.filter((event) => !event.reserved)),
      past: groupByDay(events.filter((event) => event.reserved && hasStarted(event))),
    };
  }, [data]);

  return (
    <div className="sb-page d-flex flex-column min-vh-100">
      <StarSky />
      <Navbar user={user} onLogout={onLogout} />
      <main className="container py-5">
        <header className="mb-4 mb-lg-5">
          <h1 className="sb-display sb-title sb-title-3d sb-title--long mb-3">Réservations</h1>
          <p className="fs-5 text-body-secondary m-0 sb-cal-lead">
            Retrouvez vos réservations et choisissez votre prochaine séance ou votre prochain match.
          </p>
        </header>

        {error ? <p className="sb-event-notice sb-event-notice--error" role="alert">{error}</p> : null}
        {data ? (
          <div className="d-grid gap-4">
            <Panel id="mes-reservations" title="Mes réservations">
              <EventList eventsByDay={groups.mine} onSelect={select} emptyText="Vous n'avez aucune réservation à venir." />
            </Panel>
            <Panel id="a-reserver" title="Séances et matchs à venir">
              <EventList eventsByDay={groups.open} onSelect={select} emptyText="Aucun autre événement à venir." />
            </Panel>
            {groups.past.size > 0 ? (
              <Panel id="passees" title="Réservations passées">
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

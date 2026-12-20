import type { ClubEvent } from "../shared/events";
import { EVENT_TYPES } from "../shared/events";
import { formatLongDate, formatTime } from "../shared/calendarUtils";
import { participation } from "../shared/participation";
import type { User } from "../shared/types";

/** Vue liste, utilisée sur mobile à la place des grilles. */
export default function EventList({
  eventsByDay,
  onSelect,
  emptyText = "Aucun événement sur cette période.",
  user = null,
}: {
  eventsByDay: Map<string, ClubEvent[]>;
  onSelect: (event: ClubEvent) => void;
  emptyText?: string;
  /** Pour signaler les matchs que joue son équipe. */
  user?: User | null;
}) {
  if (eventsByDay.size === 0) {
    return <p className="text-body-secondary text-center py-5 m-0">{emptyText}</p>;
  }

  return (
    <div className="d-grid gap-4">
      {[...eventsByDay.entries()].map(([day, events]) => (
        <section key={day}>
          <h3 className="sb-display sb-cal-list-date mb-2">{formatLongDate(day)}</h3>
          <ul className="list-unstyled d-grid gap-2 m-0">
            {events.map((event) => (
              <li key={event.id}>
                <button
                  type="button"
                  className={`sb-cal-item sb-ev--${event.type}`}
                  onClick={() => onSelect(event)}
                >
                  <span className="sb-cal-item-time d-flex flex-column fw-bold">
                    {formatTime(event.start)}
                    <small>{formatTime(event.end)}</small>
                  </span>
                  <span className="flex-grow-1 text-start">
                    <span className="d-block fw-bold">{event.title}</span>
                    <span className="small text-body-secondary">
                      {EVENT_TYPES[event.type]} · {event.venue.planet}, {event.venue.district}
                    </span>
                  </span>
                  <span className="sb-cal-item-spots">
                    {event.reserved
                      ? event.type === "training" ? "Inscrit" : "Spectateur"
                      : participation(user, event).kind === "playing" ? "Vous jouez"
                        : participation(user, event).kind === "refereeing" ? "Vous arbitrez" : event.spotsLeft === 0 ? "Complet" : `${event.spotsLeft} place${event.spotsLeft > 1 ? "s" : ""}`}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

import { useCallback, useEffect, useState } from "react";
import { callApi } from "./api";
import { toLocalDateTime } from "./calendarUtils";
import type { EventsData } from "./events";

/** Événements, clubs et lieux lus par l'API, avec les dates en heure locale. */
export function useEvents() {
  const [data, setData] = useState<EventsData | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const result = await callApi<EventsData>("/api/events", "GET");
    if (!result.ok) return { error: result.error ?? "Impossible de charger le calendrier. Rechargez la page." };
    return {
      data: {
        ...result.data,
        events: result.data.events.map((event) => ({
          ...event,
          start: toLocalDateTime(new Date(event.start)),
          end: toLocalDateTime(new Date(event.end)),
        })),
      },
    };
  }, []);

  const reload = useCallback(async () => {
    const result = await load();
    if (result.data) setData(result.data);
    setError(result.error ?? "");
  }, [load]);

  useEffect(() => {
    let active = true;
    load().then((result) => {
      if (!active) return;
      if (result.data) setData(result.data);
      setError(result.error ?? "");
    });
    return () => {
      active = false;
    };
  }, [load]);

  return { data, error, reload };
}

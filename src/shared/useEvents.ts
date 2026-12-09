import { useCallback, useEffect, useState } from "react";
import { callApi } from "./api";
import { toLocalDateTime } from "./calendarUtils";
import type { EventsData } from "./events";

/**
 * Événements, clubs et lieux lus par l'API, avec les dates en heure locale.
 * `query` restreint la réponse à ce que l'écran affiche (TP5 Green IT) :
 * "?from=…&to=…" pour une période du calendrier, "?scope=reservation" pour les réservations.
 * Les données affichées restent visibles pendant le chargement de la période suivante.
 */
export function useEvents(query = "") {
  const [data, setData] = useState<EventsData | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const result = await callApi<EventsData>(`/api/events${query}`, "GET");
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
  }, [query]);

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

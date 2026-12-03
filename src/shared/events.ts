// Types du calendrier, partagés entre le site et l'API (types uniquement côté serveur).

export type EventType = "training" | "match";

export interface Club {
  id: number;
  name: string;
  planet: string;
  district: string;
}

export interface Venue {
  id: number;
  name: string;
  planet: string;
  district: string;
}

export interface ClubEvent {
  id: number;
  type: EventType;
  title: string;
  /** L'API envoie de l'UTC (ISO) ; useEvents le convertit en heure locale "AAAA-MM-JJTHH:MM". */
  start: string;
  end: string;
  venue: Venue;
  /** Un club pour un entraînement, deux pour un match (domicile en premier). */
  clubIds: number[];
  description: string | null;
  capacity: number;
  spotsLeft: number;
  /** Vrai si l'utilisateur connecté a réservé. */
  reserved: boolean;
}

/** Réponse de GET /api/events. */
export interface EventsData {
  events: ClubEvent[];
  clubs: Club[];
  venues: Venue[];
}

export const EVENT_TYPES: Record<EventType, string> = {
  training: "Entraînement",
  match: "Match",
};

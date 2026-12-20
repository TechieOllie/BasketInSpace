// Types du calendrier, partagés entre le site et l'API (types uniquement côté serveur).

export type EventType = "training" | "match";

export interface Club {
  id: number;
  name: string;
  planet: string;
  district: string;
}

export interface Team {
  id: number;
  name: string;
  clubId: number;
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
  /**
   * L'équipe de chaque club, dans le même ordre que clubIds. null : tout le club pour un
   * entraînement, équipe inconnue pour un match (équipe supprimée ou match plus ancien).
   */
  teams: (Pick<Team, "id" | "name"> | null)[];
  description: string | null;
  capacity: number;
  spotsLeft: number;
  /** Vrai si l'utilisateur connecté a réservé (un match) ou s'est inscrit (un entraînement). */
  reserved: boolean;
  /** Arbitre d'un match (#91), null s'il n'en a pas : toujours null pour un entraînement. */
  referee: { id: number; pseudo: string } | null;
  /** Pseudos des joueurs inscrits à un entraînement : seulement pour son coach et les admins (#89). */
  signups?: string[];
}

/** Réponse de GET /api/events. */
export interface EventsData {
  events: ClubEvent[];
  clubs: Club[];
  /** Pour le filtre et le formulaire du calendrier : vide hors du calendrier. */
  teams: Team[];
  venues: Venue[];
}

export const EVENT_TYPES: Record<EventType, string> = {
  training: "Entraînement",
  match: "Match",
};

// Types des pages clubs, partagés entre le site et l'API (types uniquement côté serveur).

export interface ClubSummary {
  id: number;
  name: string;
  /** Vide si le club n'a pas de logo : ses initiales le remplacent. */
  logoUrl: string;
  planet: string;
  district: string;
  description: string;
}

/** Un joueur vu par le public : jamais le nom, l'e-mail ni le téléphone (US-23, US-25). */
export interface TeamPlayer {
  /** Sert au coach à composer son équipe (#88) ; jamais affiché. */
  id: number;
  pseudo: string;
  position: string | null;
}

export interface ClubMember extends TeamPlayer {
  /** Son équipe (id et nom), null s'il n'en a pas. */
  teamId: number | null;
  team: string | null;
  /** Propriétaire du club (#87). */
  owner: boolean;
  /** Noms des équipes qu'il coache. */
  coaching: string[];
}

/** Un poste de la liste gérée par les admins (US-28). */
export interface Position {
  id: number;
  name: string;
}

export interface ClubTeam {
  id: number;
  name: string;
  players: TeamPlayer[];
  coaches: { id: number; pseudo: string }[];
}

export interface ClubMatch {
  id: number;
  /** Date en UTC (ISO). */
  start: string;
  venue: string;
  planet: string;
  home: string;
  /** null si le club visiteur a été supprimé. */
  away: string | null;
  /** null si l'équipe a été supprimée, ou pour un match plus ancien que les équipes. */
  homeTeam: string | null;
  awayTeam: string | null;
  /** Arbitre (#91), qui saisit le score ; null s'il n'y en a pas. */
  referee: { id: number; pseudo: string } | null;
  /** [domicile, visiteur], null tant que le score n'est pas saisi. */
  score: [number, number] | null;
}

export interface ClubDetail extends ClubSummary {
  members: ClubMember[];
  teams: ClubTeam[];
  upcoming: ClubMatch[];
  results: ClubMatch[];
}

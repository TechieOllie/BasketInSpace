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

/** Un membre vu par le public : jamais le nom, l'e-mail ni le téléphone (US-23). */
export interface ClubMember {
  pseudo: string;
  position: string | null;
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
  /** [domicile, visiteur], null tant que le score n'est pas saisi. */
  score: [number, number] | null;
}

export interface ClubDetail extends ClubSummary {
  members: ClubMember[];
  upcoming: ClubMatch[];
  results: ClubMatch[];
}

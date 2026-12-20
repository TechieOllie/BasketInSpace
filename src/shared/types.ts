export type Role = "USER" | "ARBITRE" | "ADMIN";

// Profil renvoyé par /api/auth/me (jamais le mot de passe).
export interface User {
  id: number;
  pseudo: string;
  nom: string;
  prenom: string;
  email: string;
  telephone: string | null;
  anneeNaissance: number | null;
  planete: string;
  district: string;
  role: Role;
  /** Club, équipe et poste (US-26, US-28) : null si aucun. */
  clubId: number | null;
  equipeId: number | null;
  poste: string | null;
  /** Propriétaire de son club (#87). */
  proprietaire: boolean;
  /** Équipes qu'il coache (#88). */
  entraine: { equipeId: number }[];
}

export function isAdmin(user: User | null | undefined): boolean {
  return user?.role === "ADMIN";
}

/** Arbitre de la fédération (#91) : neutre, sans club ; il saisit le score de ses matchs. */
export function isReferee(user: User | null | undefined): boolean {
  return user?.role === "ARBITRE";
}

/** Le compte coache-t-il cette équipe (#88) ? Les droits réels sont vérifiés par l'API. */
export function coaches(user: User | null | undefined, teamId: number | null | undefined): boolean {
  return teamId != null && (user?.entraine ?? []).some((coached) => coached.equipeId === teamId);
}

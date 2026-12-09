export type Role = "USER" | "ADMIN";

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
}

export function isAdmin(user: User | null | undefined): boolean {
  return user?.role === "ADMIN";
}

// Ce qu'un utilisateur peut faire pour un événement (#89). L'API (server/reservations.ts) vérifie
// les mêmes règles ; ceci sert seulement à afficher le bon bouton.
import type { ClubEvent } from "./events";
import type { User } from "./types";

export type Participation =
  /** Peut réserver une place (match) ou s'inscrire (entraînement) ; sans compte : se connecter. */
  | { kind: "open" }
  /** Joue ce match avec son équipe : pas de place à réserver (US-35). */
  | { kind: "playing" }
  /** Arbitre ce match (#91) : pas de place à réserver non plus. */
  | { kind: "refereeing" }
  /** Entraînement d'une autre équipe ou d'un autre club (US-34). */
  | { kind: "closed"; reason: string };

export function participation(user: User | null, event: ClubEvent): Participation {
  if (!user) return { kind: "open" };
  if (event.type === "match") {
    if (event.referee?.id === user.id) return { kind: "refereeing" };
    const playing = user.equipeId !== null && event.teams.some((team) => team?.id === user.equipeId);
    return playing ? { kind: "playing" } : { kind: "open" };
  }
  const team = event.teams[0];
  if (user.clubId !== event.clubIds[0]) return { kind: "closed", reason: "Réservé aux membres du club." };
  if (team && user.equipeId !== team.id) return { kind: "closed", reason: `Réservé aux joueurs de « ${team.name} ».` };
  return { kind: "open" };
}

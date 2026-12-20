import type { IncomingMessage } from "node:http";
import type { Role } from "../src/generated/prisma/client.js";
import type { ApiResponse } from "./http.js";
import { prisma } from "./prisma.js";
import { readSession } from "./session.js";

export interface CurrentUser {
  id: number;
  pseudo: string;
  role: Role;
  /** Club du compte, et s'il en est propriétaire (#87) : relus à chaque requête. */
  clubId: number | null;
  proprietaire: boolean;
  /** Équipes que le compte coache (#88). */
  entraine: { equipeId: number }[];
}

// Le rôle est relu en base à chaque requête (et non stocké dans le cookie) :
// un compte rétrogradé ou supprimé perd ses droits immédiatement (US-10).
export async function requireUser(
  request: IncomingMessage,
  response: ApiResponse,
): Promise<CurrentUser | null> {
  const session = await readSession(request);
  if (!session) {
    response.status(401).json({ error: "Session absente ou expirée." });
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true, pseudo: true, role: true, clubId: true, proprietaire: true,
      entraine: { select: { equipeId: true } },
    },
  });
  if (!user) {
    response.status(401).json({ error: "Compte introuvable." });
    return null;
  }

  return user;
}

export async function requireAdmin(
  request: IncomingMessage,
  response: ApiResponse,
): Promise<CurrentUser | null> {
  const user = await requireUser(request, response);
  if (!user) {
    return null;
  }

  if (user.role !== "ADMIN") {
    response.status(403).json({ error: "Accès réservé aux administrateurs." });
    return null;
  }

  return user;
}

/** Coach de cette équipe, ou admin (#88). null (aucune équipe) : réservé aux admins. */
export function canCoach(user: CurrentUser, teamId: number | null): boolean {
  if (user.role === "ADMIN") return true;
  return teamId !== null && user.entraine.some((coached) => coached.equipeId === teamId);
}

// Actions d'administration (US-10, #50) : rôles membre, arbitre (#91) et admin. Appelées uniquement
// après requireAdmin.
import type { Role } from "../src/generated/prisma/client.js";
import { type AuthResult, isRecord, publicUserSelect } from "./auth.js";
import { prisma } from "./prisma.js";
import { cancelClosedTrainings } from "./reservations.js";

const ROLES: readonly Role[] = ["USER", "ARBITRE", "ADMIN"];

export async function listUsers(): Promise<AuthResult> {
  try {
    const users = await prisma.user.findMany({ select: publicUserSelect, orderBy: { pseudo: "asc" } });
    return { status: 200, body: { users } };
  } catch (error: unknown) {
    console.error("Erreur lors de la lecture des comptes :", error);
    return { status: 500, body: { error: "Impossible de lire les comptes." } };
  }
}

export async function setUserRole(adminId: number, body: unknown): Promise<AuthResult> {
  const id = isRecord(body) ? body.id : null;
  const role = isRecord(body) ? body.role : null;

  if (typeof id !== "number" || !Number.isSafeInteger(id) || !ROLES.includes(role as Role)) {
    return { status: 400, body: { error: "Compte ou rôle invalide." } };
  }

  // Empêche un admin de se retirer ses propres droits (et de laisser le site sans admin).
  if (id === adminId && role !== "ADMIN") {
    return { status: 409, body: { error: "Vous ne pouvez pas retirer vos propres droits d'administrateur." } };
  }

  try {
    const now = new Date();
    const [user] = await prisma.$transaction([
      prisma.user.update({
        where: { id },
        // Un arbitre est neutre (#91) : il quitte son club, son équipe, son poste et ses rôles de club.
        data: role === "ARBITRE"
          ? { role, clubId: null, equipeId: null, poste: null, proprietaire: false }
          : { role: role as Role },
        select: publicUserSelect,
      }),
      ...(role === "ARBITRE"
        ? [prisma.coach.deleteMany({ where: { userId: id } }), cancelClosedTrainings(prisma, id, { club: null })]
        // Sans le rôle, il n'arbitre plus ses matchs à venir ; les matchs passés gardent leur arbitre.
        : [prisma.evenement.updateMany({ where: { arbitreId: id, debut: { gt: now } }, data: { arbitreId: null } })]),
    ]);
    return { status: 200, body: { user } };
  } catch (error: unknown) {
    if (isRecord(error) && error.code === "P2025") {
      return { status: 404, body: { error: "Compte introuvable." } };
    }

    console.error("Erreur lors du changement de rôle :", error);
    return { status: 500, body: { error: "Impossible de changer le rôle." } };
  }
}

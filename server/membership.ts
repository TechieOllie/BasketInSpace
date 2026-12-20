// Club, équipe et poste de l'utilisateur connecté (US-26, US-28, #33).
// null dans la requête : quitter le club ou l'équipe, ou ne plus indiquer de poste.
import { type AuthResult, isRecord, publicUserSelect } from "./auth.js";
import { readId } from "./events.js";
import { prisma } from "./prisma.js";

// Rejoindre un club fait quitter le précédent : un membre n'en a jamais qu'un seul.
// L'équipe est effacée dans la même requête, car elle appartient à l'ancien club.
export async function setClub(userId: number, body: unknown): Promise<AuthResult> {
  const clubId = readTarget(body, "clubId");
  if (clubId === undefined) return { status: 400, body: { error: "Club invalide." } };

  try {
    if (clubId !== null && !(await prisma.club.findUnique({ where: { id: clubId }, select: { id: true } }))) {
      return { status: 404, body: { error: "Ce club n'existe pas." } };
    }
    // Déjà membre de ce club : rien à changer, et l'équipe est conservée. Sinon, le membre
    // perd son équipe, la propriété de l'ancien club et ses équipes de coach (#87).
    await prisma.$transaction([
      prisma.user.updateMany({
        where: { id: userId, OR: [{ clubId: null }, { clubId: { not: clubId } }] },
        data: { clubId, equipeId: null, proprietaire: false },
      }),
      prisma.coach.deleteMany({
        where: { userId, ...(clubId === null ? {} : { equipe: { clubId: { not: clubId } } }) },
      }),
    ]);
    return await currentUser(userId);
  } catch (error: unknown) {
    return saveError(error);
  }
}

export async function setTeam(userId: number, body: unknown): Promise<AuthResult> {
  const teamId = readTarget(body, "teamId");
  if (teamId === undefined) return { status: 400, body: { error: "Équipe invalide." } };

  try {
    if (teamId === null) {
      await prisma.user.updateMany({ where: { id: userId }, data: { equipeId: null } });
      return await currentUser(userId);
    }

    const team = await prisma.equipe.findUnique({ where: { id: teamId }, select: { clubId: true } });
    if (!team) return { status: 404, body: { error: "Cette équipe n'existe plus." } };

    // Le club est vérifié par la mise à jour elle-même : il ne peut pas changer entre les deux.
    const { count } = await prisma.user.updateMany({
      where: { id: userId, clubId: team.clubId },
      data: { equipeId: teamId },
    });
    if (count === 0) {
      return { status: 409, body: { error: "Rejoignez d'abord le club de cette équipe." } };
    }
    return await currentUser(userId);
  } catch (error: unknown) {
    return saveError(error);
  }
}

export async function setPosition(userId: number, body: unknown): Promise<AuthResult> {
  const positionId = readTarget(body, "positionId");
  if (positionId === undefined) return { status: 400, body: { error: "Poste invalide." } };

  try {
    const position = positionId === null ? null : await prisma.poste.findUnique({ where: { id: positionId } });
    if (positionId !== null && !position) {
      return { status: 404, body: { error: "Ce poste n'existe plus. Rechargez la page." } };
    }
    await prisma.user.updateMany({ where: { id: userId }, data: { poste: position?.nom ?? null } });
    return await currentUser(userId);
  } catch (error: unknown) {
    return saveError(error);
  }
}

/** Un identifiant, null pour « aucun », ou undefined si la valeur est absente ou invalide. */
function readTarget(body: unknown, key: string): number | null | undefined {
  if (!isRecord(body)) return undefined;
  return body[key] === null ? null : readId(body[key]) ?? undefined;
}

async function currentUser(userId: number): Promise<AuthResult> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: publicUserSelect });
  return user
    ? { status: 200, body: { user } }
    : { status: 404, body: { error: "Compte introuvable." } };
}

function saveError(error: unknown): AuthResult {
  console.error("Erreur lors de la mise à jour du club, de l'équipe ou du poste :", error);
  return { status: 500, body: { error: "Impossible d'enregistrer ce changement." } };
}

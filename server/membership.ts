// Club et équipe de l'utilisateur connecté (US-26, #33). null dans la requête : quitter le club ou l'équipe.
// L'équipe et le poste d'un joueur sont choisis par son coach (server/coach.ts, #88).
import { type AuthResult, isRecord, publicUserSelect } from "./auth.js";
import { readId } from "./events.js";
import { prisma } from "./prisma.js";
import { cancelClosedTrainings } from "./reservations.js";

// Rejoindre un club fait quitter le précédent : un membre n'en a jamais qu'un seul.
// L'équipe est effacée dans la même requête, car elle appartient à l'ancien club.
export async function setClub(userId: number, body: unknown): Promise<AuthResult> {
  const clubId = readTarget(body, "clubId");
  if (clubId === undefined) return { status: 400, body: { error: "Club invalide." } };

  try {
    // Un arbitre est neutre (#91) : il n'appartient à aucun club.
    const account = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
    if (clubId !== null && account?.role === "ARBITRE") {
      return { status: 403, body: { error: "Un arbitre n'appartient à aucun club." } };
    }
    if (clubId !== null && !(await prisma.club.findUnique({ where: { id: clubId }, select: { id: true } }))) {
      return { status: 404, body: { error: "Ce club n'existe pas." } };
    }
    // Déjà membre de ce club : rien à changer, et l'équipe est conservée. Sinon, le membre
    // perd son équipe et son poste, la propriété de l'ancien club et ses équipes de coach (#87, #88).
    await prisma.$transaction([
      prisma.user.updateMany({
        where: { id: userId, OR: [{ clubId: null }, { clubId: { not: clubId } }] },
        data: { clubId, equipeId: null, poste: null, proprietaire: false },
      }),
      prisma.coach.deleteMany({
        where: { userId, ...(clubId === null ? {} : { equipe: { clubId: { not: clubId } } }) },
      }),
      // Ses inscriptions aux entraînements à venir de l'ancien club sont annulées (#89).
      cancelClosedTrainings(prisma, userId, { club: clubId }),
    ]);
    return await currentUser(userId);
  } catch (error: unknown) {
    return saveError(error);
  }
}

// Le coach place ses joueurs (server/coach.ts, #88) : le membre peut seulement quitter son équipe.
export async function setTeam(userId: number, body: unknown): Promise<AuthResult> {
  if (readTarget(body, "teamId") !== null) {
    return { status: 403, body: { error: "C'est le coach qui ajoute les joueurs à son équipe." } };
  }
  try {
    // Le poste venait du coach de l'équipe : il part avec elle.
    // Ses inscriptions aux entraînements à venir de l'équipe sont annulées (#89).
    await prisma.$transaction([
      prisma.user.updateMany({ where: { id: userId, equipeId: { not: null } }, data: { equipeId: null, poste: null } }),
      cancelClosedTrainings(prisma, userId, { team: null }),
    ]);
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
  console.error("Erreur lors de la mise à jour du club ou de l'équipe :", error);
  return { status: 500, body: { error: "Impossible d'enregistrer ce changement." } };
}

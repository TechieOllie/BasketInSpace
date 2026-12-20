// Rôle de coach (#88) : composer ses équipes (US-32) et planifier leurs événements (US-33).
// Un admin a les mêmes droits sur toutes les équipes. Les scores restent aux arbitres et aux admins.
import { isRecord } from "./auth.js";
import { readId } from "./events.js";
import { canCoach, type CurrentUser } from "./guards.js";
import { prisma } from "./prisma.js";
import { cancelClosedTrainings, cancelOwnMatchSeats } from "./reservations.js";
import type { ApiResult } from "./respond.js";

const NOT_YOUR_TEAM = "Seuls les coachs de cette équipe et les admins peuvent la composer.";

/**
 * Place un membre dans une équipe ou l'en retire ({ userId, teamId }), ou change son poste
 * ({ userId, positionId }). null : retirer de l'équipe, ou plus de poste.
 * - le joueur doit être membre du club de l'équipe ;
 * - le coach ne prend pas un joueur à une équipe qu'il ne coache pas ;
 * - le poste n'est donné que par un coach de l'équipe du joueur, et s'efface quand il la quitte.
 */
export async function setPlayer(user: CurrentUser, body: unknown): Promise<ApiResult> {
  if (!isRecord(body)) return { status: 400, body: { error: "Joueur invalide." } };
  const userId = readId(body.userId);
  const hasTeam = "teamId" in body;
  if (userId === null || hasTeam === ("positionId" in body)) {
    return { status: 400, body: { error: "Indiquez le joueur, et son équipe ou son poste." } };
  }
  const target = readTarget(hasTeam ? body.teamId : body.positionId);
  if (target === undefined) return { status: 400, body: { error: hasTeam ? "Équipe invalide." : "Poste invalide." } };

  try {
    const player = await prisma.user.findUnique({ where: { id: userId }, select: { clubId: true, equipeId: true } });
    if (!player) return { status: 404, body: { error: "Ce compte n'existe plus." } };
    return hasTeam ? await moveToTeam(user, userId, player, target) : await givePosition(user, userId, player, target);
  } catch (error: unknown) {
    console.error("Erreur lors de la composition d'une équipe :", error);
    return { status: 500, body: { error: "Impossible d'enregistrer ce changement." } };
  }
}

async function moveToTeam(
  user: CurrentUser,
  userId: number,
  player: { clubId: number | null; equipeId: number | null },
  teamId: number | null,
): Promise<ApiResult> {
  if (player.equipeId === teamId) return { status: 200, body: {} };
  // Retirer un joueur, ou le prendre à son équipe actuelle, demande d'en être le coach.
  if (player.equipeId !== null && !canCoach(user, player.equipeId)) {
    return {
      status: teamId === null ? 403 : 409,
      body: { error: teamId === null ? NOT_YOUR_TEAM : "Ce joueur est déjà dans une équipe que vous ne coachez pas." },
    };
  }

  if (teamId !== null) {
    const team = await prisma.equipe.findUnique({ where: { id: teamId }, select: { clubId: true } });
    if (!team) return { status: 404, body: { error: "Cette équipe n'existe plus." } };
    if (!canCoach(user, teamId)) return { status: 403, body: { error: NOT_YOUR_TEAM } };
    if (player.clubId !== team.clubId) {
      return { status: 409, body: { error: "Ce joueur n'est pas membre du club de cette équipe." } };
    }
  }

  const count = await prisma.$transaction(async (tx) => {
    // Le club et l'équipe lus plus haut ne doivent pas avoir changé entre-temps.
    const { count: moved } = await tx.user.updateMany({
      where: { id: userId, clubId: player.clubId, equipeId: player.equipeId },
      // Retiré de l'équipe : son poste, donné par le coach, est effacé.
      data: teamId === null ? { equipeId: null, poste: null } : { equipeId: teamId },
    });
    // Ses inscriptions aux entraînements à venir de l'ancienne équipe sont annulées (#89).
    if (moved === 1) await cancelClosedTrainings(tx, userId, { team: teamId });
    // Et ses places de spectateur pour les matchs de sa nouvelle équipe, qu'il joue (#90).
    if (moved === 1 && teamId !== null) await cancelOwnMatchSeats(tx, userId, teamId);
    return moved;
  });
  return count === 1 ? { status: 200, body: {} } : changedMeanwhile();
}

async function givePosition(
  user: CurrentUser,
  userId: number,
  player: { equipeId: number | null },
  positionId: number | null,
): Promise<ApiResult> {
  if (player.equipeId === null) return { status: 409, body: { error: "Ce joueur n'est dans aucune équipe." } };
  if (!canCoach(user, player.equipeId)) return { status: 403, body: { error: NOT_YOUR_TEAM } };

  const position = positionId === null ? null : await prisma.poste.findUnique({ where: { id: positionId } });
  if (positionId !== null && !position) {
    return { status: 404, body: { error: "Ce poste n'existe plus. Rechargez la page." } };
  }
  const { count } = await prisma.user.updateMany({
    where: { id: userId, equipeId: player.equipeId },
    data: { poste: position?.nom ?? null },
  });
  return count === 1 ? { status: 200, body: {} } : changedMeanwhile();
}

/** Un identifiant, null pour « aucun », ou undefined si la valeur est invalide. */
function readTarget(value: unknown): number | null | undefined {
  return value === null ? null : readId(value) ?? undefined;
}

function changedMeanwhile(): ApiResult {
  return { status: 409, body: { error: "Ce joueur a changé d'équipe entre-temps. Rechargez la page." } };
}

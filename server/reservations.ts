// Réservations de l'utilisateur connecté (US-18, US-19, #14) et inscriptions des joueurs (#89).
// - Entraînement : inscription réservée aux joueurs de son équipe, ou aux membres du club pour un
//   entraînement de tout le club (US-34). La capacité compte les joueurs inscrits.
// - Match : place de spectateur (US-36, #90). Les joueurs des deux équipes jouent sans réserver (US-35) ;
//   la capacité d'un match ne compte donc que les spectateurs.
import type { Prisma } from "../src/generated/prisma/client.js";
import { readEventId } from "./events.js";
import { prisma } from "./prisma.js";
import type { ApiResult } from "./respond.js";

type Db = Pick<typeof prisma, "reservation">;

export async function createReservation(userId: number, body: unknown): Promise<ApiResult> {
  const eventId = readEventId(body);
  if (eventId === null) return { status: 400, body: { error: "Événement invalide." } };

  try {
    const [event, user] = await Promise.all([
      prisma.evenement.findUnique({
        where: { id: eventId },
        select: {
          debut: true, type: true, clubHoteId: true, equipeHoteId: true, equipeInviteId: true, arbitreId: true,
          clubHote: { select: { nom: true } }, equipeHote: { select: { nom: true } },
        },
      }),
      prisma.user.findUnique({ where: { id: userId }, select: { clubId: true, equipeId: true } }),
    ]);
    if (!event || !user) return { status: 404, body: { error: "Événement introuvable." } };
    if (event.debut <= new Date()) {
      return { status: 409, body: { error: "Cet événement a déjà commencé." } };
    }
    const refusal = event.arbitreId === userId
      ? { status: 409, body: { error: "Vous arbitrez ce match : vous n'avez pas de place à réserver." } }
      : refuse(event, user);
    if (refusal) return refusal;

    // Vérification et insertion en une seule requête : deux personnes ne peuvent pas prendre la
    // dernière place en même temps, et un joueur qui vient de quitter son équipe ne s'inscrit pas.
    const inserted = await prisma.$executeRaw`
      INSERT INTO "Reservation" ("userId", "evenementId", "creeLe")
      SELECT ${userId}, e."id", ${new Date().toISOString()}
      FROM "Evenement" e
      WHERE e."id" = ${eventId}
        AND (SELECT COUNT(*) FROM "Reservation" r WHERE r."evenementId" = e."id") < e."capacite"
        AND (e."arbitreId" IS NULL OR e."arbitreId" <> ${userId})
        AND (e."type" <> 'ENTRAINEMENT' OR EXISTS (
          SELECT 1 FROM "User" u
          WHERE u."id" = ${userId} AND u."clubId" = e."clubHoteId"
            AND (e."equipeHoteId" IS NULL OR u."equipeId" = e."equipeHoteId")))
      ON CONFLICT DO NOTHING`;
    if (inserted === 1) return { status: 201, body: {} };

    const existing = await prisma.reservation.findUnique({
      where: { userId_evenementId: { userId, evenementId: eventId } },
      select: { id: true },
    });
    const training = event.type === "ENTRAINEMENT";
    return {
      status: 409,
      body: {
        error: existing
          ? training ? "Vous êtes déjà inscrit à cet entraînement." : "Vous avez déjà réservé ce match."
          : training ? "Cet entraînement est complet, ou vous n'êtes plus dans son équipe." : "Ce match est complet.",
      },
    };
  } catch (error: unknown) {
    console.error("Erreur lors de la réservation :", error);
    return { status: 500, body: { error: "Impossible d'enregistrer la réservation." } };
  }
}

function refuse(
  event: {
    type: string; clubHoteId: number; equipeHoteId: number | null; equipeInviteId: number | null;
    clubHote: { nom: string }; equipeHote: { nom: string } | null;
  },
  user: { clubId: number | null; equipeId: number | null },
): ApiResult | null {
  if (event.type === "MATCH") {
    const playing = user.equipeId !== null && [event.equipeHoteId, event.equipeInviteId].includes(user.equipeId);
    return playing
      ? { status: 409, body: { error: "Vous jouez ce match : vous n'avez pas de place à réserver." } }
      : null;
  }
  if (user.clubId !== event.clubHoteId) {
    return { status: 403, body: { error: `Seuls les membres de ${event.clubHote.nom} s'inscrivent à cet entraînement.` } };
  }
  if (event.equipeHote && user.equipeId !== event.equipeHoteId) {
    return { status: 403, body: { error: `Seuls les joueurs de « ${event.equipeHote.nom} » s'inscrivent à cet entraînement.` } };
  }
  return null;
}

export async function cancelReservation(userId: number, body: unknown): Promise<ApiResult> {
  const eventId = readEventId(body);
  if (eventId === null) return { status: 400, body: { error: "Événement invalide." } };

  try {
    const where = { userId, evenementId: eventId };
    const { count } = await prisma.reservation.deleteMany({
      where: { ...where, evenement: { debut: { gt: new Date() } } },
    });
    if (count > 0) return { status: 200, body: {} };

    return (await prisma.reservation.count({ where })) > 0
      ? { status: 409, body: { error: "Cet événement a déjà commencé : il n'est plus annulable." } }
      : { status: 404, body: { error: "Réservation introuvable." } };
  } catch (error: unknown) {
    console.error("Erreur lors de l'annulation :", error);
    return { status: 500, body: { error: "Impossible d'annuler la réservation." } };
  }
}

/**
 * Annule les inscriptions d'un joueur aux entraînements à venir qui ne lui sont plus ouverts,
 * après un changement d'équipe ou de club (#89). Les inscriptions passées sont conservées.
 * - team : sa nouvelle équipe (null : aucune) ; les entraînements des autres équipes sont annulés ;
 * - club : son nouveau club (null : aucun) ; les entraînements des autres clubs sont annulés.
 */
export function cancelClosedTrainings(db: Db, userId: number, change: { team: number | null } | { club: number | null }) {
  const scope: Prisma.EvenementWhereInput = "team" in change
    ? { equipeHoteId: change.team === null ? { not: null } : { not: change.team } }
    : change.club === null ? {} : { clubHoteId: { not: change.club } };
  return db.reservation.deleteMany({
    where: { userId, evenement: { type: "ENTRAINEMENT", debut: { gt: new Date() }, ...scope } },
  });
}

/**
 * Annule les places de spectateur d'un joueur pour les matchs à venir de sa nouvelle équipe (US-36,
 * #90) : il les joue, et ne compte pas parmi les spectateurs. Les matchs passés ne changent pas.
 */
export function cancelOwnMatchSeats(db: Db, userId: number, teamId: number) {
  return db.reservation.deleteMany({
    where: {
      userId,
      evenement: { type: "MATCH", debut: { gt: new Date() }, OR: [{ equipeHoteId: teamId }, { equipeInviteId: teamId }] },
    },
  });
}

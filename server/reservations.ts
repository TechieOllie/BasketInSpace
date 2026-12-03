// Réservations de l'utilisateur connecté (US-18, US-19, #14).
import { readEventId } from "./events.js";
import { prisma } from "./prisma.js";
import type { ApiResult } from "./respond.js";

export async function createReservation(userId: number, body: unknown): Promise<ApiResult> {
  const eventId = readEventId(body);
  if (eventId === null) return { status: 400, body: { error: "Événement invalide." } };

  try {
    const event = await prisma.evenement.findUnique({ where: { id: eventId }, select: { debut: true } });
    if (!event) return { status: 404, body: { error: "Événement introuvable." } };
    if (event.debut <= new Date()) {
      return { status: 409, body: { error: "Cet événement a déjà commencé." } };
    }

    // Vérification et insertion en une seule requête : deux personnes ne peuvent pas
    // prendre la dernière place en même temps.
    const inserted = await prisma.$executeRaw`
      INSERT INTO "Reservation" ("userId", "evenementId", "creeLe")
      SELECT ${userId}, e."id", ${new Date().toISOString()}
      FROM "Evenement" e
      WHERE e."id" = ${eventId}
        AND (SELECT COUNT(*) FROM "Reservation" r WHERE r."evenementId" = e."id") < e."capacite"
      ON CONFLICT DO NOTHING`;
    if (inserted === 1) return { status: 201, body: {} };

    const existing = await prisma.reservation.findUnique({
      where: { userId_evenementId: { userId, evenementId: eventId } },
      select: { id: true },
    });
    return {
      status: 409,
      body: { error: existing ? "Vous avez déjà réservé cet événement." : "Cet événement est complet." },
    };
  } catch (error: unknown) {
    console.error("Erreur lors de la réservation :", error);
    return { status: 500, body: { error: "Impossible d'enregistrer la réservation." } };
  }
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

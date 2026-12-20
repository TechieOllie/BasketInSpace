// Événements (events.ts) : un match oppose deux équipes de clubs différents, l'équipe d'un entraînement
// est facultative, un coach ne planifie que pour ses équipes, l'arbitre est tiré au sort.
import { describe, expect, it } from "vitest";
import { createClub, createTeam, createVenue, eventBody, prisma, signUp } from "./helpers.js";

async function twoClubs() {
  const [home, away] = [await createClub(), await createClub()];
  return { home, away, homeTeam: await createTeam(home.id), awayTeam: await createTeam(away.id) };
}

describe("match", () => {
  it("exige deux équipes de deux clubs différents", async () => {
    const admin = await signUp({ role: "ADMIN" });
    const { home, away, homeTeam, awayTeam } = await twoClubs();
    const sameClubTeam = await createTeam(home.id);
    const venue = await createVenue();
    const match = (clubIds: number[], teamIds: (number | null)[]) =>
      admin.post("/api/events", eventBody({ type: "match", clubIds, teamIds, venueId: venue.id }));

    expect((await match([home.id], [homeTeam.id])).status).toBe(400);
    expect((await match([home.id, away.id], [homeTeam.id, null])).status).toBe(400);
    expect((await match([home.id, home.id], [homeTeam.id, sameClubTeam.id])).status).toBe(400);
    // Une équipe qui n'appartient pas au club de son côté.
    expect((await match([home.id, away.id], [awayTeam.id, homeTeam.id])).status).toBe(400);
    expect((await match([home.id, away.id], [homeTeam.id, awayTeam.id])).status).toBe(201);
  });

  it("tire un arbitre libre au sort, et aucun quand ils sont tous pris", async () => {
    const admin = await signUp({ role: "ADMIN" });
    const { home, away, homeTeam, awayTeam } = await twoClubs();
    const venue = await createVenue();
    // Une date lointaine et propre à ce test : aucun autre match ne la chevauche.
    const body = eventBody({ type: "match", clubIds: [home.id, away.id], teamIds: [homeTeam.id, awayTeam.id], venueId: venue.id, daysFromNow: 3000 });
    const busy = await prisma.user.findMany({ where: { role: "ARBITRE" }, select: { id: true } });
    const referee = await signUp({ role: "ARBITRE" });

    const first = await admin.post("/api/events", body);
    const drawn = await prisma.evenement.findUniqueOrThrow({ where: { id: first.body.id } });
    expect([referee.id, ...busy.map((user) => user.id)]).toContain(drawn.arbitreId);

    // Tous les arbitres sont pris sur ce créneau : le match suivant n'en a pas.
    await prisma.user.updateMany({ where: { role: "ARBITRE", id: { not: drawn.arbitreId ?? 0 } }, data: { role: "USER" } });
    const second = await admin.post("/api/events", body);
    expect((await prisma.evenement.findUniqueOrThrow({ where: { id: second.body.id } })).arbitreId).toBeNull();
    await prisma.user.updateMany({ where: { id: { in: busy.map((user) => user.id) } }, data: { role: "ARBITRE" } });
  });
});

describe("entraînement", () => {
  it("accepte une équipe ou tout le club, et exige un titre", async () => {
    const admin = await signUp({ role: "ADMIN" });
    const club = await createClub();
    const team = await createTeam(club.id);
    const venue = await createVenue();

    expect((await admin.post("/api/events", eventBody({ type: "training", clubIds: [club.id], teamIds: [team.id], venueId: venue.id }))).status).toBe(201);
    expect((await admin.post("/api/events", eventBody({ type: "training", clubIds: [club.id], teamIds: [null], venueId: venue.id }))).status).toBe(201);
    expect((await admin.post("/api/events", { ...eventBody({ type: "training", clubIds: [club.id], teamIds: [null], venueId: venue.id }), title: "" })).status).toBe(400);
  });

  it("refuse une fin avant le début", async () => {
    const admin = await signUp({ role: "ADMIN" });
    const club = await createClub();
    const venue = await createVenue();
    const body = eventBody({ type: "training", clubIds: [club.id], teamIds: [null], venueId: venue.id });
    expect((await admin.post("/api/events", { ...body, end: body.start })).status).toBe(400);
  });
});

describe("coach", () => {
  it("ne planifie que les événements de ses équipes, jamais pour tout le club", async () => {
    const { home, away, homeTeam, awayTeam } = await twoClubs();
    const otherTeam = await createTeam(home.id);
    const coach = await signUp({ clubId: home.id });
    await prisma.coach.create({ data: { equipeId: homeTeam.id, userId: coach.id } });
    const member = await signUp({ clubId: home.id });
    const venue = await createVenue();
    const training = (teamId: number | null) => eventBody({ type: "training", clubIds: [home.id], teamIds: [teamId], venueId: venue.id });

    expect((await coach.post("/api/events", training(homeTeam.id))).status).toBe(201);
    expect((await coach.post("/api/events", training(otherTeam.id))).status).toBe(403);
    expect((await coach.post("/api/events", training(null))).status).toBe(403);
    expect((await member.post("/api/events", training(homeTeam.id))).status).toBe(403);
    // Un match à l'extérieur de son équipe reste le sien.
    expect((await coach.post("/api/events", eventBody({ type: "match", clubIds: [away.id, home.id], teamIds: [awayTeam.id, homeTeam.id], venueId: venue.id }))).status).toBe(201);
  });
});

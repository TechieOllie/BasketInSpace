// Réservations et inscriptions (reservations.ts) : complet, déjà commencé, déjà réservé, entraînement
// réservé aux joueurs de l'équipe, place de spectateur interdite aux joueurs et à l'arbitre du match.
import { describe, expect, it } from "vitest";
import { createClub, createEvent, createTeam, prisma, signUp } from "./helpers.js";

describe("place de spectateur", () => {
  it("refuse un match complet, déjà commencé ou déjà réservé", async () => {
    const [home, away] = [await createClub(), await createClub()];
    const match = await createEvent({ type: "MATCH", homeClubId: home.id, awayClubId: away.id, hoursFromNow: 48, capacity: 1 });
    const started = await createEvent({ type: "MATCH", homeClubId: home.id, awayClubId: away.id, hoursFromNow: -1 });
    const [first, second] = [await signUp(), await signUp()];

    expect((await first.post("/api/reservations", { id: match.id })).status).toBe(201);
    expect((await first.post("/api/reservations", { id: match.id })).status).toBe(409);
    expect((await second.post("/api/reservations", { id: match.id })).status).toBe(409);
    expect((await second.post("/api/reservations", { id: started.id })).status).toBe(409);
    expect((await second.post("/api/reservations", { id: 999_999 })).status).toBe(404);
  });

  it("ne prend pas la dernière place deux fois quand deux demandes arrivent ensemble", async () => {
    const [home, away] = [await createClub(), await createClub()];
    const match = await createEvent({ type: "MATCH", homeClubId: home.id, awayClubId: away.id, hoursFromNow: 48, capacity: 1 });
    const fans = await Promise.all([signUp(), signUp(), signUp(), signUp()]);

    const replies = await Promise.all(fans.map((fan) => fan.post("/api/reservations", { id: match.id })));
    expect(replies.filter((reply) => reply.status === 201)).toHaveLength(1);
    expect(await prisma.reservation.count({ where: { evenementId: match.id } })).toBe(1);
  });

  it("refuse une place aux joueurs des deux équipes et à l'arbitre", async () => {
    const [home, away] = [await createClub(), await createClub()];
    const [homeTeam, awayTeam] = [await createTeam(home.id), await createTeam(away.id)];
    const referee = await signUp({ role: "ARBITRE" });
    const match = await createEvent({
      type: "MATCH", homeClubId: home.id, awayClubId: away.id, homeTeamId: homeTeam.id, awayTeamId: awayTeam.id,
      hoursFromNow: 48, refereeId: referee.id,
    });
    const player = await signUp({ clubId: away.id, equipeId: awayTeam.id });

    expect((await player.post("/api/reservations", { id: match.id })).status).toBe(409);
    expect((await referee.post("/api/reservations", { id: match.id })).status).toBe(409);
  });

  it("annule une place à venir, pas une place passée", async () => {
    const [home, away] = [await createClub(), await createClub()];
    const fan = await signUp();
    const past = await createEvent({ type: "MATCH", homeClubId: home.id, awayClubId: away.id, hoursFromNow: -48 });
    await prisma.reservation.create({ data: { userId: fan.id, evenementId: past.id } });

    expect((await fan.delete("/api/reservations", { id: past.id })).status).toBe(409);
    expect((await fan.delete("/api/reservations", { id: 999_999 })).status).toBe(404);
  });
});

describe("inscription à un entraînement", () => {
  it("est réservée aux joueurs de l'équipe, ou aux membres du club pour tout le club", async () => {
    const club = await createClub();
    const [team, otherTeam] = [await createTeam(club.id), await createTeam(club.id)];
    const teamTraining = await createEvent({ type: "ENTRAINEMENT", homeClubId: club.id, homeTeamId: team.id, hoursFromNow: 24 });
    const clubTraining = await createEvent({ type: "ENTRAINEMENT", homeClubId: club.id, hoursFromNow: 24 });
    const player = await signUp({ clubId: club.id, equipeId: team.id });
    const otherPlayer = await signUp({ clubId: club.id, equipeId: otherTeam.id });
    const outsider = await signUp();

    expect((await player.post("/api/reservations", { id: teamTraining.id })).status).toBe(201);
    expect((await otherPlayer.post("/api/reservations", { id: teamTraining.id })).status).toBe(403);
    expect((await otherPlayer.post("/api/reservations", { id: clubTraining.id })).status).toBe(201);
    expect((await outsider.post("/api/reservations", { id: clubTraining.id })).status).toBe(403);
  });

  it("est annulée pour les entraînements à venir quand le joueur quitte son équipe, pas pour les passés", async () => {
    const club = await createClub();
    const team = await createTeam(club.id);
    const upcoming = await createEvent({ type: "ENTRAINEMENT", homeClubId: club.id, homeTeamId: team.id, hoursFromNow: 24 });
    const past = await createEvent({ type: "ENTRAINEMENT", homeClubId: club.id, homeTeamId: team.id, hoursFromNow: -24 });
    const player = await signUp({ clubId: club.id, equipeId: team.id });
    expect((await player.post("/api/reservations", { id: upcoming.id })).status).toBe(201);
    await prisma.reservation.create({ data: { userId: player.id, evenementId: past.id } });

    expect((await player.patch("/api/account/team", { teamId: null })).status).toBe(200);
    const left = await prisma.reservation.findMany({ where: { userId: player.id }, select: { evenementId: true } });
    expect(left.map((reservation) => reservation.evenementId)).toEqual([past.id]);
  });
});

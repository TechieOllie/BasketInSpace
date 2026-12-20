// Équipes et postes (clubAdmin.ts, positions.ts) : noms valides et uniques, droits du propriétaire,
// suppression d'une équipe sans retirer ses joueurs du club.
import { describe, expect, it } from "vitest";
import { createClub, createTeam, prisma, signUp, unique } from "./helpers.js";

describe("équipes d'un club", () => {
  it("exige un nom, unique dans le club", async () => {
    const admin = await signUp({ role: "ADMIN" });
    const club = await createClub();
    const name = unique("Équipe");

    expect((await admin.post("/api/clubs/teams", { clubId: club.id, name: "  " })).status).toBe(400);
    expect((await admin.post("/api/clubs/teams", { clubId: club.id, name: "x".repeat(61) })).status).toBe(400);
    expect((await admin.post("/api/clubs/teams", { clubId: club.id, name })).status).toBe(201);
    expect((await admin.post("/api/clubs/teams", { clubId: club.id, name })).status).toBe(409);

    // Le même nom reste possible dans un autre club.
    const other = await createClub();
    expect((await admin.post("/api/clubs/teams", { clubId: other.id, name })).status).toBe(201);
  });

  it("réserve la gestion au propriétaire du club et aux admins", async () => {
    const club = await createClub();
    const otherClub = await createClub();
    const owner = await signUp({ clubId: club.id });
    await prisma.user.update({ where: { id: owner.id }, data: { proprietaire: true } });
    const member = await signUp({ clubId: club.id });

    expect((await owner.post("/api/clubs/teams", { clubId: club.id, name: unique("A") })).status).toBe(201);
    expect((await owner.post("/api/clubs/teams", { clubId: otherClub.id, name: unique("A") })).status).toBe(403);
    expect((await member.post("/api/clubs/teams", { clubId: club.id, name: unique("A") })).status).toBe(403);
  });

  it("garde les joueurs dans le club quand l'équipe est supprimée, sans équipe ni poste", async () => {
    const admin = await signUp({ role: "ADMIN" });
    const club = await createClub();
    const team = await createTeam(club.id);
    const player = await signUp({ clubId: club.id, equipeId: team.id });
    await prisma.user.update({ where: { id: player.id }, data: { poste: "Pivot" } });

    expect((await admin.delete("/api/clubs/teams", { id: team.id })).status).toBe(200);
    const after = await prisma.user.findUniqueOrThrow({ where: { id: player.id } });
    expect(after).toMatchObject({ clubId: club.id, equipeId: null, poste: null });
  });

  it("ne nomme coach qu'un membre du club", async () => {
    const admin = await signUp({ role: "ADMIN" });
    const club = await createClub();
    const team = await createTeam(club.id);
    const member = await signUp({ clubId: club.id });
    const outsider = await signUp();

    expect((await admin.put("/api/clubs/coaches", { teamId: team.id, userIds: [outsider.id] })).status).toBe(409);
    expect((await admin.put("/api/clubs/coaches", { teamId: team.id, userIds: [member.id] })).status).toBe(200);
  });
});

describe("liste des postes", () => {
  it("exige un nom unique, réservé aux admins", async () => {
    const admin = await signUp({ role: "ADMIN" });
    const member = await signUp();
    const name = unique("Poste");

    expect((await member.post("/api/admin/positions", { name })).status).toBe(403);
    expect((await admin.post("/api/admin/positions", { name: "" })).status).toBe(400);
    expect((await admin.post("/api/admin/positions", { name })).status).toBe(201);
    expect((await admin.post("/api/admin/positions", { name })).status).toBe(409);
  });
});

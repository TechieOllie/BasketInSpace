// Club et équipe d'un membre (membership.ts, coach.ts) : un seul club, l'équipe choisie par le coach,
// et l'équipe effacée au changement de club.
import { describe, expect, it } from "vitest";
import { createClub, createTeam, prisma, signUp } from "./helpers.js";

describe("club d'un membre", () => {
  it("n'appartient qu'à un club, et perd son équipe en changeant de club", async () => {
    const first = await createClub();
    const second = await createClub();
    const team = await createTeam(first.id);
    const member = await signUp({ clubId: first.id, equipeId: team.id });

    // Rejoindre le même club ne change rien.
    expect((await member.patch("/api/account/club", { clubId: first.id })).body.user.equipeId).toBe(team.id);

    const reply = await member.patch("/api/account/club", { clubId: second.id });
    expect(reply.status).toBe(200);
    expect(reply.body.user).toMatchObject({ clubId: second.id, equipeId: null });
  });

  it("refuse un club qui n'existe pas (404)", async () => {
    const member = await signUp();
    expect((await member.patch("/api/account/club", { clubId: 999_999 })).status).toBe(404);
  });
});

describe("équipe d'un membre", () => {
  it("ne laisse pas un membre rejoindre une équipe lui-même, mais le laisse la quitter", async () => {
    const club = await createClub();
    const team = await createTeam(club.id);
    const member = await signUp({ clubId: club.id });

    expect((await member.patch("/api/account/team", { teamId: team.id })).status).toBe(403);

    await prisma.user.update({ where: { id: member.id }, data: { equipeId: team.id, poste: "Ailier" } });
    const reply = await member.patch("/api/account/team", { teamId: null });
    expect(reply.status).toBe(200);
    expect(reply.body.user).toMatchObject({ equipeId: null, poste: null });
  });

  it("laisse le coach placer un membre de son club dans son équipe, et seulement là", async () => {
    const club = await createClub();
    const otherClub = await createClub();
    const team = await createTeam(club.id);
    const otherTeam = await createTeam(club.id);
    const coach = await signUp({ clubId: club.id });
    await prisma.coach.create({ data: { equipeId: team.id, userId: coach.id } });
    const member = await signUp({ clubId: club.id });
    const outsider = await signUp({ clubId: otherClub.id });

    expect((await coach.patch("/api/clubs/players", { userId: member.id, teamId: team.id })).status).toBe(200);
    expect((await coach.patch("/api/clubs/players", { userId: outsider.id, teamId: team.id })).status).toBe(409);
    expect((await coach.patch("/api/clubs/players", { userId: member.id, teamId: otherTeam.id })).status).toBe(403);
  });
});

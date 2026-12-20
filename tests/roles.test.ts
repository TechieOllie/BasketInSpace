// Rôles et accès (guards.ts, admin.ts) : session obligatoire, actions réservées aux admins, arbitre neutre.
import { describe, expect, it } from "vitest";
import { Client, createClub, createTeam, prisma, signUp } from "./helpers.js";

describe("sessions et droits", () => {
  it("refuse une route protégée sans session (401)", async () => {
    const visitor = new Client();
    expect((await visitor.patch("/api/account/club", { clubId: null })).status).toBe(401);
    expect((await visitor.get("/api/admin/users")).status).toBe(401);
  });

  it("renvoie { user: null } à un visiteur, et le profil à un compte connecté", async () => {
    const visitor = new Client();
    const reply = await visitor.get("/api/auth/me");
    expect(reply.status).toBe(200);
    expect(reply.body.user).toBeNull();

    const member = await signUp();
    expect((await member.get("/api/auth/me")).body.user.id).toBe(member.id);
  });

  it("refuse l'administration à un membre (403)", async () => {
    const member = await signUp();
    expect((await member.get("/api/admin/users")).status).toBe(403);
    expect((await member.patch("/api/admin/users", { id: member.id, role: "ADMIN" })).status).toBe(403);
  });

  it("perd ses droits dès que le rôle change en base", async () => {
    const admin = await signUp({ role: "ADMIN" });
    expect((await admin.get("/api/admin/users")).status).toBe(200);
    await prisma.user.update({ where: { id: admin.id }, data: { role: "USER" } });
    expect((await admin.get("/api/admin/users")).status).toBe(403);
  });
});

describe("changer un rôle", () => {
  it("empêche un admin de se retirer ses propres droits (409)", async () => {
    const admin = await signUp({ role: "ADMIN" });
    const reply = await admin.patch("/api/admin/users", { id: admin.id, role: "USER" });
    expect(reply.status).toBe(409);
  });

  it("refuse un rôle inconnu (400)", async () => {
    const admin = await signUp({ role: "ADMIN" });
    const member = await signUp();
    expect((await admin.patch("/api/admin/users", { id: member.id, role: "SUPERADMIN" })).status).toBe(400);
  });

  it("fait quitter son club, son équipe et ses rôles de club à un nouvel arbitre", async () => {
    const admin = await signUp({ role: "ADMIN" });
    const club = await createClub();
    const team = await createTeam(club.id);
    const member = await signUp({ clubId: club.id, equipeId: team.id });
    await prisma.user.update({ where: { id: member.id }, data: { proprietaire: true, poste: "Meneur" } });
    await prisma.coach.create({ data: { equipeId: team.id, userId: member.id } });

    expect((await admin.patch("/api/admin/users", { id: member.id, role: "ARBITRE" })).status).toBe(200);
    const after = await prisma.user.findUniqueOrThrow({ where: { id: member.id }, include: { entraine: true } });
    expect(after).toMatchObject({ role: "ARBITRE", clubId: null, equipeId: null, poste: null, proprietaire: false });
    expect(after.entraine).toHaveLength(0);

    // Un arbitre n'appartient à aucun club.
    expect((await member.patch("/api/account/club", { clubId: club.id })).status).toBe(403);
  });
});

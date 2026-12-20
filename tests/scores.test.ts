// Scores (scores.ts) : un match terminé seulement, des entiers de 0 à 999, saisis par l'arbitre du match
// ou un admin.
import { describe, expect, it } from "vitest";
import { createClub, createEvent, signUp } from "./helpers.js";

async function finishedMatch(refereeId?: number) {
  const [home, away] = [await createClub(), await createClub()];
  return createEvent({ type: "MATCH", homeClubId: home.id, awayClubId: away.id, hoursFromNow: -5, refereeId });
}

describe("saisie d'un score", () => {
  it("n'accepte que des entiers de 0 à 999, ou null pour retirer le score", async () => {
    const admin = await signUp({ role: "ADMIN" });
    const match = await finishedMatch();
    for (const score of [[-1, 50], [1000, 50], [1.5, 50], ["64", 50], [64], [64, 50, 3]]) {
      expect((await admin.patch("/api/scores", { id: match.id, score })).status, JSON.stringify(score)).toBe(400);
    }
    expect((await admin.patch("/api/scores", { id: match.id, score: [0, 999] })).status).toBe(200);
    expect((await admin.patch("/api/scores", { id: match.id, score: null })).status).toBe(200);
  });

  it("refuse un match pas encore terminé, ou un entraînement", async () => {
    const admin = await signUp({ role: "ADMIN" });
    const [home, away] = [await createClub(), await createClub()];
    const inProgress = await createEvent({ type: "MATCH", homeClubId: home.id, awayClubId: away.id, hoursFromNow: -1 });
    const training = await createEvent({ type: "ENTRAINEMENT", homeClubId: home.id, hoursFromNow: -5 });

    expect((await admin.patch("/api/scores", { id: inProgress.id, score: [60, 58] })).status).toBe(409);
    expect((await admin.patch("/api/scores", { id: training.id, score: [60, 58] })).status).toBe(404);
  });

  it("est réservée à l'arbitre du match et aux admins", async () => {
    const referee = await signUp({ role: "ARBITRE" });
    const otherReferee = await signUp({ role: "ARBITRE" });
    const member = await signUp();
    const match = await finishedMatch(referee.id);

    expect((await member.patch("/api/scores", { id: match.id, score: [60, 58] })).status).toBe(403);
    expect((await otherReferee.patch("/api/scores", { id: match.id, score: [60, 58] })).status).toBe(403);
    expect((await referee.patch("/api/scores", { id: match.id, score: [60, 58] })).status).toBe(200);

    // Les matchs sans score d'un arbitre : seulement les siens.
    const pending = await otherReferee.get("/api/scores/pending");
    expect(pending.status).toBe(200);
    expect(pending.body.matches.map((m: { id: number }) => m.id)).not.toContain(match.id);
    expect((await member.get("/api/scores/pending")).status).toBe(403);
  });

  it("publie les résultats saisis", async () => {
    const admin = await signUp({ role: "ADMIN" });
    const match = await finishedMatch();
    await admin.patch("/api/scores", { id: match.id, score: [71, 70] });
    const results = await admin.get("/api/scores");
    expect(results.body.matches.find((m: { id: number }) => m.id === match.id)?.score).toEqual([71, 70]);
  });
});

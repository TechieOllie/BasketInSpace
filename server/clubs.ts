// Clubs, membres et matchs, visibles par tous (US-22, US-23, US-24, #16).
import type { ClubDetail, ClubMatch, ClubSummary } from "../src/shared/clubs.js";
import type { Prisma } from "../src/generated/prisma/client.js";
import { prisma } from "./prisma.js";
import type { ApiResult } from "./respond.js";

const MAX_MATCHES = 5;

const matchSelect = {
  id: true,
  debut: true,
  scoreHote: true,
  scoreInvite: true,
  lieu: { select: { nom: true, planete: true } },
  clubHote: { select: { nom: true } },
  clubInvite: { select: { nom: true } },
} as const satisfies Prisma.EvenementSelect;

type MatchRow = Prisma.EvenementGetPayload<{ select: typeof matchSelect }>;
type ClubRow = { id: number; nom: string; logoUrl: string; planete: string; district: string; description: string };

/** id vient de l'adresse (?id=3) : null pour la liste de tous les clubs. */
export async function getClubs(id: string | null): Promise<ApiResult> {
  try {
    if (id === null) {
      const rows = await prisma.club.findMany({ orderBy: { nom: "asc" } });
      return { status: 200, body: { clubs: rows.map(toSummary) } };
    }

    const club = /^[1-9]\d{0,8}$/.test(id) ? await readClub(Number(id)) : null;
    return club
      ? { status: 200, body: { club } }
      : { status: 404, body: { error: "Ce club n'existe pas." } };
  } catch (error: unknown) {
    console.error("Erreur lors de la lecture des clubs :", error);
    return { status: 500, body: { error: "Impossible de lire les clubs." } };
  }
}

async function readClub(id: number): Promise<ClubDetail | null> {
  const now = new Date();
  const matches = {
    type: "MATCH",
    OR: [{ clubHoteId: id }, { clubInviteId: id }],
  } satisfies Prisma.EvenementWhereInput;

  const [club, upcoming, results] = await Promise.all([
    prisma.club.findUnique({
      where: { id },
      // Seuls le pseudo et le poste sont lus : le reste du compte est privé.
      include: { membres: { select: { pseudo: true, poste: true }, orderBy: { pseudo: "asc" } } },
    }),
    prisma.evenement.findMany({
      where: { ...matches, debut: { gt: now } },
      select: matchSelect,
      orderBy: { debut: "asc" },
      take: MAX_MATCHES,
    }),
    prisma.evenement.findMany({
      where: { ...matches, debut: { lte: now }, scoreHote: { not: null }, scoreInvite: { not: null } },
      select: matchSelect,
      orderBy: { debut: "desc" },
      take: MAX_MATCHES,
    }),
  ]);
  if (!club) return null;

  return {
    ...toSummary(club),
    members: club.membres.map((member) => ({ pseudo: member.pseudo, position: member.poste })),
    upcoming: upcoming.map(toMatch),
    results: results.map(toMatch),
  };
}

function toSummary(row: ClubRow): ClubSummary {
  return {
    id: row.id,
    name: row.nom,
    logoUrl: row.logoUrl,
    planet: row.planete,
    district: row.district,
    description: row.description,
  };
}

function toMatch(row: MatchRow): ClubMatch {
  return {
    id: row.id,
    start: row.debut.toISOString(),
    venue: row.lieu.nom,
    planet: row.lieu.planete,
    home: row.clubHote.nom,
    away: row.clubInvite?.nom ?? null,
    score: row.scoreHote === null || row.scoreInvite === null ? null : [row.scoreHote, row.scoreInvite],
  };
}

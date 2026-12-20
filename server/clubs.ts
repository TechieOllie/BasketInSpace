// Clubs, équipes, membres et matchs, visibles par tous (US-22 à US-25, #16, #33).
import type { ClubDetail, ClubMatch, ClubSummary, TeamPlayer } from "../src/shared/clubs.js";
import type { Prisma } from "../src/generated/prisma/client.js";
import { prisma } from "./prisma.js";
import type { ApiResult } from "./respond.js";

const MAX_MATCHES = 5;

export const matchSelect = {
  id: true,
  debut: true,
  scoreHote: true,
  scoreInvite: true,
  lieu: { select: { nom: true, planete: true } },
  clubHote: { select: { nom: true } },
  clubInvite: { select: { nom: true } },
  equipeHote: { select: { nom: true } },
  equipeInvite: { select: { nom: true } },
  arbitre: { select: { id: true, pseudo: true } },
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
      // Seuls l'id, le pseudo, le poste, l'équipe et les rôles sont lus : le reste du compte est privé.
      include: {
        membres: {
          select: { id: true, pseudo: true, poste: true, equipeId: true, proprietaire: true },
          orderBy: { pseudo: "asc" },
        },
        equipes: {
          select: { id: true, nom: true, coachs: { select: { user: { select: { id: true, pseudo: true } } } } },
          orderBy: { nom: "asc" },
        },
      },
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
    members: club.membres.map((member) => ({
      ...toMember(member),
      teamId: member.equipeId,
      team: club.equipes.find((team) => team.id === member.equipeId)?.nom ?? null,
      owner: member.proprietaire,
      coaching: club.equipes
        .filter((team) => team.coachs.some((coach) => coach.user.id === member.id))
        .map((team) => team.nom),
    })),
    teams: club.equipes.map((team) => ({
      id: team.id,
      name: team.nom,
      players: club.membres.filter((member) => member.equipeId === team.id).map(toMember),
      coaches: team.coachs.map((coach) => coach.user),
    })),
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

function toMember(row: { id: number; pseudo: string; poste: string | null }): TeamPlayer {
  return { id: row.id, pseudo: row.pseudo, position: row.poste };
}

export function toMatch(row: MatchRow): ClubMatch {
  return {
    id: row.id,
    start: row.debut.toISOString(),
    venue: row.lieu.nom,
    planet: row.lieu.planete,
    home: row.clubHote.nom,
    away: row.clubInvite?.nom ?? null,
    homeTeam: row.equipeHote?.nom ?? null,
    awayTeam: row.equipeInvite?.nom ?? null,
    referee: row.arbitre,
    score: row.scoreHote === null || row.scoreInvite === null ? null : [row.scoreHote, row.scoreInvite],
  };
}

// Gestion d'un club (#87) : ses équipes et leurs coachs (US-31), par un propriétaire du club
// ou un admin ; ses propriétaires (US-30), par un admin seulement.
import type { CurrentUser } from "./guards.js";
import { isRecord, isUniqueConstraintError, readText } from "./auth.js";
import { readId } from "./events.js";
import { prisma } from "./prisma.js";
import type { ApiResult } from "./respond.js";

const MAX_NAME_LENGTH = 60;
const FORBIDDEN: ApiResult = { status: 403, body: { error: "Seuls les propriétaires de ce club et les admins peuvent le gérer." } };

/** Un admin gère tous les clubs ; un propriétaire, seulement le sien. */
export function canManageClub(user: CurrentUser, clubId: number): boolean {
  return user.role === "ADMIN" || (user.proprietaire && user.clubId === clubId);
}

export async function createTeam(user: CurrentUser, body: unknown): Promise<ApiResult> {
  const clubId = isRecord(body) ? readId(body.clubId) : null;
  if (clubId === null) return { status: 400, body: { error: "Club invalide." } };
  if (!canManageClub(user, clubId)) return FORBIDDEN;
  const name = readName(body);
  if ("error" in name) return { status: 400, body: name };

  try {
    const club = await prisma.club.findUnique({ where: { id: clubId }, select: { id: true } });
    if (!club) return { status: 404, body: { error: "Ce club n'existe pas." } };

    const team = await prisma.equipe.create({ data: { nom: name.value, clubId }, select: { id: true } });
    return { status: 201, body: { id: team.id } };
  } catch (error: unknown) {
    return teamError(error);
  }
}

// Seul le nom est modifiable : changer de club séparerait l'équipe de ses joueurs.
export async function renameTeam(user: CurrentUser, body: unknown): Promise<ApiResult> {
  const team = await readTeam(user, body);
  if ("status" in team) return team;
  const name = readName(body);
  if ("error" in name) return { status: 400, body: name };

  try {
    const { count } = await prisma.equipe.updateMany({ where: { id: team.id }, data: { nom: name.value } });
    if (count === 0) return { status: 404, body: { error: "Équipe introuvable." } };
    return { status: 200, body: { id: team.id } };
  } catch (error: unknown) {
    return teamError(error);
  }
}

// Les joueurs restent dans le club (leur equipeId devient null) ; les coachs de l'équipe
// ne la coachent plus (voir le schéma).
export async function deleteTeam(user: CurrentUser, body: unknown): Promise<ApiResult> {
  const team = await readTeam(user, body);
  if ("status" in team) return team;

  try {
    // Ses joueurs restent dans le club, sans équipe ni poste : le poste venait de son coach (#88).
    const [, { count }] = await prisma.$transaction([
      prisma.user.updateMany({ where: { equipeId: team.id }, data: { poste: null } }),
      prisma.equipe.deleteMany({ where: { id: team.id } }),
    ]);
    if (count === 0) return { status: 404, body: { error: "Équipe introuvable." } };
    return { status: 200, body: {} };
  } catch (error: unknown) {
    console.error("Erreur lors de la suppression de l'équipe :", error);
    return { status: 500, body: { error: "Impossible de supprimer l'équipe." } };
  }
}

/** Remplace les coachs d'une équipe : { teamId, userIds }, des membres de son club. */
export async function setCoaches(user: CurrentUser, body: unknown): Promise<ApiResult> {
  const team = await readTeam(user, body, "teamId");
  if ("status" in team) return team;
  const given: unknown[] = isRecord(body) && Array.isArray(body.userIds) ? body.userIds : [];
  const userIds = [...new Set(given.map(readId))];
  if (!isRecord(body) || !Array.isArray(body.userIds) || userIds.includes(null)) {
    return { status: 400, body: { error: "Coachs invalides." } };
  }
  const ids = userIds as number[];

  try {
    // Dans une transaction : un membre qui quitte le club pendant ce temps ne reste pas coach.
    const saved = await prisma.$transaction(async (tx) => {
      const members = await tx.user.count({ where: { id: { in: ids }, clubId: team.clubId } });
      if (members !== ids.length) return false;
      await tx.coach.deleteMany({ where: { equipeId: team.id } });
      if (ids.length > 0) await tx.coach.createMany({ data: ids.map((userId) => ({ equipeId: team.id, userId })) });
      return true;
    });
    return saved
      ? { status: 200, body: { id: team.id } }
      : { status: 409, body: { error: "Un coach doit être membre du club de l'équipe." } };
  } catch (error: unknown) {
    console.error("Erreur lors du choix des coachs :", error);
    return { status: 500, body: { error: "Impossible d'enregistrer les coachs." } };
  }
}

/** Admin seulement : { clubId, userId, owner }. Un propriétaire est un membre du club. */
export async function setOwner(user: CurrentUser, body: unknown): Promise<ApiResult> {
  if (user.role !== "ADMIN") return { status: 403, body: { error: "Seuls les admins nomment les propriétaires." } };
  const clubId = isRecord(body) ? readId(body.clubId) : null;
  const userId = isRecord(body) ? readId(body.userId) : null;
  const owner = isRecord(body) ? body.owner : null;
  if (clubId === null || userId === null || typeof owner !== "boolean") {
    return { status: 400, body: { error: "Membre ou rôle invalide." } };
  }

  try {
    const { count } = await prisma.user.updateMany({ where: { id: userId, clubId }, data: { proprietaire: owner } });
    if (count === 0) return { status: 409, body: { error: "Ce compte n'est pas membre de ce club." } };
    return { status: 200, body: {} };
  } catch (error: unknown) {
    console.error("Erreur lors du choix du propriétaire :", error);
    return { status: 500, body: { error: "Impossible d'enregistrer ce changement." } };
  }
}

/** L'équipe désignée par body[key], si l'utilisateur peut gérer son club. */
async function readTeam(user: CurrentUser, body: unknown, key = "id"): Promise<{ id: number; clubId: number } | ApiResult> {
  const id = isRecord(body) ? readId(body[key]) : null;
  if (id === null) return { status: 400, body: { error: "Équipe invalide." } };
  try {
    const team = await prisma.equipe.findUnique({ where: { id }, select: { id: true, clubId: true } });
    if (!team) return { status: 404, body: { error: "Équipe introuvable." } };
    return canManageClub(user, team.clubId) ? team : FORBIDDEN;
  } catch (error: unknown) {
    console.error("Erreur lors de la lecture de l'équipe :", error);
    return { status: 500, body: { error: "Impossible de lire l'équipe." } };
  }
}

function readName(body: unknown): { value: string } | { error: string } {
  const value = isRecord(body) ? readText(body.name) : null;
  if (!value) return { error: "Le nom de l'équipe est obligatoire." };
  if (value.length > MAX_NAME_LENGTH) {
    return { error: `Le nom de l'équipe ne doit pas dépasser ${MAX_NAME_LENGTH} caractères.` };
  }
  return { value };
}

function teamError(error: unknown): ApiResult {
  if (isUniqueConstraintError(error)) {
    return { status: 409, body: { error: "Ce club a déjà une équipe de ce nom." } };
  }
  console.error("Erreur lors de l'enregistrement de l'équipe :", error);
  return { status: 500, body: { error: "Impossible d'enregistrer l'équipe." } };
}

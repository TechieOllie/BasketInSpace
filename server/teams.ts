// Gestion des équipes d'un club par un admin (US-27, #33). Appelée uniquement après requireAdmin.
import { isRecord, isUniqueConstraintError, readText } from "./auth.js";
import { readId } from "./events.js";
import { prisma } from "./prisma.js";
import type { ApiResult } from "./respond.js";

const MAX_NAME_LENGTH = 60;

export async function createTeam(body: unknown): Promise<ApiResult> {
  const clubId = isRecord(body) ? readId(body.clubId) : null;
  if (clubId === null) return { status: 400, body: { error: "Club invalide." } };
  const name = readName(body);
  if ("error" in name) return { status: 400, body: name };

  try {
    const club = await prisma.club.findUnique({ where: { id: clubId }, select: { id: true } });
    if (!club) return { status: 404, body: { error: "Ce club n'existe pas." } };

    const team = await prisma.equipe.create({ data: { nom: name.value, clubId }, select: { id: true } });
    return { status: 201, body: { id: team.id } };
  } catch (error: unknown) {
    return saveError(error);
  }
}

// Seul le nom est modifiable : changer de club séparerait l'équipe de ses joueurs.
export async function renameTeam(body: unknown): Promise<ApiResult> {
  const id = isRecord(body) ? readId(body.id) : null;
  if (id === null) return { status: 400, body: { error: "Équipe invalide." } };
  const name = readName(body);
  if ("error" in name) return { status: 400, body: name };

  try {
    const { count } = await prisma.equipe.updateMany({ where: { id }, data: { nom: name.value } });
    if (count === 0) return { status: 404, body: { error: "Équipe introuvable." } };
    return { status: 200, body: { id } };
  } catch (error: unknown) {
    return saveError(error);
  }
}

// Les joueurs restent dans le club : leur equipeId devient null (voir le schéma).
export async function deleteTeam(body: unknown): Promise<ApiResult> {
  const id = isRecord(body) ? readId(body.id) : null;
  if (id === null) return { status: 400, body: { error: "Équipe invalide." } };

  try {
    const { count } = await prisma.equipe.deleteMany({ where: { id } });
    if (count === 0) return { status: 404, body: { error: "Équipe introuvable." } };
    return { status: 200, body: {} };
  } catch (error: unknown) {
    console.error("Erreur lors de la suppression de l'équipe :", error);
    return { status: 500, body: { error: "Impossible de supprimer l'équipe." } };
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

function saveError(error: unknown): ApiResult {
  if (isUniqueConstraintError(error)) {
    return { status: 409, body: { error: "Ce club a déjà une équipe de ce nom." } };
  }
  console.error("Erreur lors de l'enregistrement de l'équipe :", error);
  return { status: 500, body: { error: "Impossible d'enregistrer l'équipe." } };
}

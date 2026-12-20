// Liste des postes (US-28, #33) : lue par les membres, gérée par les admins (après requireAdmin).
import { isRecord, isUniqueConstraintError, readText } from "./auth.js";
import { readId } from "./events.js";
import { prisma } from "./prisma.js";
import type { ApiResult } from "./respond.js";

const MAX_NAME_LENGTH = 40;

export async function listPositions(): Promise<ApiResult> {
  try {
    const rows = await prisma.poste.findMany({ orderBy: { id: "asc" } });
    return { status: 200, body: { positions: rows.map((row) => ({ id: row.id, name: row.nom })) } };
  } catch (error: unknown) {
    console.error("Erreur lors de la lecture des postes :", error);
    return { status: 500, body: { error: "Impossible de lire les postes." } };
  }
}

export async function createPosition(body: unknown): Promise<ApiResult> {
  const name = readName(body);
  if ("error" in name) return { status: 400, body: name };

  try {
    const position = await prisma.poste.create({ data: { nom: name.value }, select: { id: true } });
    return { status: 201, body: { id: position.id } };
  } catch (error: unknown) {
    return saveError(error);
  }
}

// Les membres qui ont ce poste suivent le nouveau nom.
export async function renamePosition(body: unknown): Promise<ApiResult> {
  const id = isRecord(body) ? readId(body.id) : null;
  if (id === null) return { status: 400, body: { error: "Poste invalide." } };
  const name = readName(body);
  if ("error" in name) return { status: 400, body: name };

  try {
    const position = await prisma.poste.findUnique({ where: { id } });
    if (!position) return { status: 404, body: { error: "Poste introuvable." } };

    await prisma.$transaction([
      prisma.poste.update({ where: { id }, data: { nom: name.value } }),
      prisma.user.updateMany({ where: { poste: position.nom }, data: { poste: name.value } }),
    ]);
    return { status: 200, body: { id } };
  } catch (error: unknown) {
    return saveError(error);
  }
}

// Les membres qui ont ce poste n'en ont plus.
export async function deletePosition(body: unknown): Promise<ApiResult> {
  const id = isRecord(body) ? readId(body.id) : null;
  if (id === null) return { status: 400, body: { error: "Poste invalide." } };

  try {
    const position = await prisma.poste.findUnique({ where: { id } });
    if (!position) return { status: 404, body: { error: "Poste introuvable." } };

    await prisma.$transaction([
      prisma.poste.deleteMany({ where: { id } }),
      prisma.user.updateMany({ where: { poste: position.nom }, data: { poste: null } }),
    ]);
    return { status: 200, body: {} };
  } catch (error: unknown) {
    console.error("Erreur lors de la suppression du poste :", error);
    return { status: 500, body: { error: "Impossible de supprimer le poste." } };
  }
}

function readName(body: unknown): { value: string } | { error: string } {
  const value = isRecord(body) ? readText(body.name) : null;
  if (!value) return { error: "Le nom du poste est obligatoire." };
  if (value.length > MAX_NAME_LENGTH) {
    return { error: `Le nom du poste ne doit pas dépasser ${MAX_NAME_LENGTH} caractères.` };
  }
  return { value };
}

function saveError(error: unknown): ApiResult {
  if (isUniqueConstraintError(error)) {
    return { status: 409, body: { error: "Ce poste est déjà dans la liste." } };
  }
  console.error("Erreur lors de l'enregistrement du poste :", error);
  return { status: 500, body: { error: "Impossible d'enregistrer le poste." } };
}

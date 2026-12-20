// Scores des matchs (#15) : résultats publics (US-20), saisie par l'arbitre du match (US-37, #91) ou
// par un admin (US-21). listPendingScores et setScore sont appelées après requireUser et vérifient
// elles-mêmes ces droits.
import type { Prisma } from "../src/generated/prisma/client.js";
import { isRecord } from "./auth.js";
import { matchSelect, toMatch } from "./clubs.js";
import { readId } from "./events.js";
import type { CurrentUser } from "./guards.js";
import { prisma } from "./prisma.js";
import type { ApiResult } from "./respond.js";

const MAX_SCORE = 999;

/** Les matchs terminés dont le score est saisi, du plus récent au plus ancien. */
export function listScores(): Promise<ApiResult> {
  return listFinished({ scoreHote: { not: null }, scoreInvite: { not: null } });
}

const NOT_YOUR_MATCH = "Seuls l'arbitre du match et les admins saisissent son score.";

/** Un admin : tous les matchs. Un arbitre : seulement ceux qu'il arbitre. Les autres : aucun. */
function scoreScope(user: CurrentUser): Prisma.EvenementWhereInput | null {
  if (user.role === "ADMIN") return {};
  return user.role === "ARBITRE" ? { arbitreId: user.id } : null;
}

/** Les matchs terminés qui attendent leur score : tous pour un admin, les siens pour un arbitre. */
export function listPendingScores(user: CurrentUser): Promise<ApiResult> {
  const scope = scoreScope(user);
  if (!scope) return Promise.resolve({ status: 403, body: { error: NOT_YOUR_MATCH } });
  return listFinished({ ...scope, OR: [{ scoreHote: null }, { scoreInvite: null }] });
}

async function listFinished(where: Prisma.EvenementWhereInput): Promise<ApiResult> {
  try {
    const rows = await prisma.evenement.findMany({
      where: { ...where, type: "MATCH", fin: { lte: new Date() } },
      select: matchSelect,
      orderBy: [{ debut: "desc" }, { id: "desc" }],
    });
    return { status: 200, body: { matches: rows.map(toMatch) } };
  } catch (error: unknown) {
    console.error("Erreur lors de la lecture des scores :", error);
    return { status: 500, body: { error: "Impossible de lire les scores." } };
  }
}

// score : [domicile, visiteur], ou null pour retirer un score saisi par erreur.
export async function setScore(user: CurrentUser, body: unknown): Promise<ApiResult> {
  const scope = scoreScope(user);
  if (!scope) return { status: 403, body: { error: NOT_YOUR_MATCH } };
  const id = isRecord(body) ? readId(body.id) : null;
  if (id === null) return { status: 400, body: { error: "Match invalide." } };
  const score = readScore(body);
  if (score === undefined) {
    return { status: 400, body: { error: `Les deux scores doivent être des nombres entiers entre 0 et ${MAX_SCORE}.` } };
  }

  try {
    const { count } = await prisma.evenement.updateMany({
      where: { ...scope, id, type: "MATCH", fin: { lte: new Date() } },
      data: { scoreHote: score?.[0] ?? null, scoreInvite: score?.[1] ?? null },
    });
    if (count === 1) return { status: 200, body: { id } };

    const event = await prisma.evenement.findUnique({ where: { id }, select: { type: true, arbitreId: true } });
    if (event?.type !== "MATCH") return { status: 404, body: { error: "Match introuvable." } };
    if (user.role !== "ADMIN" && event.arbitreId !== user.id) return { status: 403, body: { error: NOT_YOUR_MATCH } };
    return { status: 409, body: { error: "Ce match n'est pas encore terminé." } };
  } catch (error: unknown) {
    console.error("Erreur lors de l'enregistrement du score :", error);
    return { status: 500, body: { error: "Impossible d'enregistrer le score." } };
  }
}

/** undefined si la valeur est absente ou invalide. */
function readScore(body: unknown): [number, number] | null | undefined {
  if (!isRecord(body)) return undefined;
  const { score } = body;
  if (score === null) return null;
  if (!Array.isArray(score) || score.length !== 2) return undefined;
  const [home, away] = score as unknown[];
  return isPoints(home) && isPoints(away) ? [home, away] : undefined;
}

function isPoints(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= MAX_SCORE;
}

// Paramètres du compte de l'utilisateur connecté (US-29, #53).
import {
  type AuthResult,
  hashPassword,
  isRecord,
  checkPhone,
  isUniqueConstraintError,
  MIN_PASSWORD_LENGTH,
  parseProfileInput,
  publicUserSelect,
  readText,
  verifyPassword,
} from "./auth.js";
import { prisma } from "./prisma.js";

export async function updateProfile(userId: number, body: unknown): Promise<AuthResult> {
  const phoneError = checkPhone(body);
  if (phoneError) {
    return phoneError;
  }

  const input = parseProfileInput(body);
  if (!input) {
    return { status: 400, body: { error: "Les informations du compte sont invalides." } };
  }

  try {
    const user = await prisma.user.update({
      where: { id: userId },
      data: input,
      select: publicUserSelect,
    });

    // Le pseudo est inscrit dans le cookie de session : on le réémet.
    return {
      status: 200,
      body: { user },
      sessionUser: { userId: user.id, pseudo: user.pseudo },
    };
  } catch (error: unknown) {
    if (isUniqueConstraintError(error)) {
      return { status: 409, body: { error: "Le pseudo ou l'adresse e-mail est déjà utilisé." } };
    }

    console.error("Erreur lors de la mise à jour du compte :", error);
    return { status: 500, body: { error: "Impossible de mettre à jour le compte." } };
  }
}

export async function changePassword(userId: number, body: unknown): Promise<AuthResult> {
  const current = isRecord(body) ? readText(body.motDePasseActuel) : null;
  const next = isRecord(body) ? readText(body.nouveauMotDePasse) : null;

  if (!current || !next) {
    return { status: 400, body: { error: "L'ancien et le nouveau mot de passe sont obligatoires." } };
  }
  if (next.length < MIN_PASSWORD_LENGTH) {
    return {
      status: 400,
      body: { error: `Le nouveau mot de passe doit contenir au moins ${MIN_PASSWORD_LENGTH} caractères.` },
    };
  }

  try {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { motDePasse: true } });
    if (!user || !verifyPassword(current, user.motDePasse)) {
      return { status: 403, body: { error: "Le mot de passe actuel est incorrect." } };
    }

    await prisma.user.update({ where: { id: userId }, data: { motDePasse: hashPassword(next) } });
    return { status: 200, body: {} };
  } catch (error: unknown) {
    console.error("Erreur lors du changement de mot de passe :", error);
    return { status: 500, body: { error: "Impossible de changer le mot de passe." } };
  }
}

export async function deleteAccount(userId: number, body: unknown): Promise<AuthResult> {
  const password = isRecord(body) ? readText(body.motDePasse) : null;
  if (!password) {
    return { status: 400, body: { error: "Confirmez la suppression avec votre mot de passe." } };
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { motDePasse: true, role: true },
    });
    if (!user || !verifyPassword(password, user.motDePasse)) {
      return { status: 403, body: { error: "Le mot de passe est incorrect." } };
    }

    // Le site doit toujours garder au moins un administrateur.
    if (user.role === "ADMIN" && (await prisma.user.count({ where: { role: "ADMIN" } })) <= 1) {
      return {
        status: 409,
        body: { error: "Vous êtes le dernier administrateur : nommez-en un autre avant de supprimer votre compte." },
      };
    }

    // Les réservations sont supprimées en cascade ; les commandes sont conservées
    // mais anonymisées (userId passe à null, voir le schéma).
    await prisma.user.delete({ where: { id: userId } });

    return { status: 200, body: {}, clearSession: true };
  } catch (error: unknown) {
    console.error("Erreur lors de la suppression du compte :", error);
    return { status: 500, body: { error: "Impossible de supprimer le compte." } };
  }
}

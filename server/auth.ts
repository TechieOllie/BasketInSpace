import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { Prisma, type Role } from "../src/generated/prisma/client.js";
import { prisma } from "./prisma.js";
import { isSessionSecretConfigured } from "./session.js";

export interface AuthResult {
  status: number;
  body: {
    error?: string;
    user?: AuthUser;
    users?: AuthUser[];
  };
  sessionUser?: {
    userId: number;
    pseudo: string;
  };
  clearSession?: boolean;
}

export interface AuthUser {
  id: number;
  nom: string;
  prenom: string;
  pseudo: string;
  email: string;
  telephone?: string | null;
  anneeNaissance?: number | null;
  planete?: string;
  district?: string;
  role?: Role;
}

export interface ProfileInput {
  nom: string;
  prenom: string;
  pseudo: string;
  email: string;
  /** Facultatifs (TP5 Green IT, RGESN 1.6) : null si non renseignés. */
  telephone: string | null;
  anneeNaissance: number | null;
  planete: string;
  district: string;
}

interface RegistrationInput extends ProfileInput {
  motDePasse: string;
}

export const MIN_PASSWORD_LENGTH = 8;

// Champs renvoyés au navigateur : jamais le mot de passe.
export const publicUserSelect = {
  id: true,
  nom: true,
  prenom: true,
  pseudo: true,
  email: true,
  telephone: true,
  anneeNaissance: true,
  planete: true,
  district: true,
  role: true,
} as const;

export async function registerAccount(body: unknown): Promise<AuthResult> {
  if (!isSessionSecretConfigured()) {
    return {
      status: 503,
      body: { error: "Le service de session n'est pas configuré." },
    };
  }

  const phoneError = checkPhone(body);
  if (phoneError) {
    return phoneError;
  }

  const input = parseRegistrationInput(body);

  if (!input) {
    return {
      status: 400,
      body: { error: "Les champs obligatoires de l'inscription sont invalides." },
    };
  }

  try {
    const user = await prisma.user.create({
      data: { ...input, motDePasse: hashPassword(input.motDePasse) },
      select: publicUserSelect,
    });

    return {
      status: 201,
      body: { user },
      sessionUser: { userId: user.id, pseudo: user.pseudo },
    };
  } catch (error: unknown) {
    if (isUniqueConstraintError(error)) {
      return {
        status: 409,
        body: { error: "Le pseudo ou l'adresse e-mail est déjà utilisé." },
      };
    }

    console.error("Erreur lors de la création du compte :", error);
    return { status: 500, body: { error: "Impossible de créer le compte." } };
  }
}

export async function loginAccount(body: unknown): Promise<AuthResult> {
  if (!isSessionSecretConfigured()) {
    return {
      status: 503,
      body: { error: "Le service de session n'est pas configuré." },
    };
  }

  if (!isRecord(body)) {
    return { status: 400, body: { error: "L'e-mail et le mot de passe sont obligatoires." } };
  }

  const identifier = readText(body.email);
  const password = readText(body.motDePasse);

  if (!identifier || !password) {
    return { status: 400, body: { error: "L'e-mail et le mot de passe sont obligatoires." } };
  }

  try {
    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: identifier.toLowerCase() }, { pseudo: identifier }],
      },
    });

    if (!user || !verifyPassword(password, user.motDePasse)) {
      return { status: 401, body: { error: "E-mail, pseudo ou mot de passe incorrect." } };
    }

    return {
      status: 200,
      body: {
        user: {
          id: user.id,
          pseudo: user.pseudo,
          prenom: user.prenom,
          nom: user.nom,
          email: user.email,
          role: user.role,
        },
      },
      sessionUser: { userId: user.id, pseudo: user.pseudo },
    };
  } catch (error: unknown) {
    console.error("Erreur lors de la connexion :", error);
    return { status: 500, body: { error: "Impossible de se connecter." } };
  }
}

export async function getSessionUser(userId: number): Promise<AuthUser | null> {
  return prisma.user.findUnique({
    where: { id: userId },
    select: publicUserSelect,
  });
}

function parseRegistrationInput(body: unknown): RegistrationInput | null {
  if (!isRecord(body)) {
    return null;
  }

  const profile = parseProfileInput(body);
  const motDePasse = readText(body.motDePasse);

  if (!profile || !motDePasse || motDePasse.length < MIN_PASSWORD_LENGTH) {
    return null;
  }

  return { ...profile, motDePasse };
}

// Numéro de téléphone (US-08, #58) : un « + » facultatif au début, puis des chiffres
// séparés au besoin par des espaces, des points ou des tirets ; de 6 à 15 chiffres
// en tout (15 est le maximum international, norme E.164).
// La même règle est reprise dans le navigateur : src/shared/phone.ts.
const PHONE_FORMAT = /^\+?[0-9][0-9 .-]*$/;
const PHONE_MIN_DIGITS = 6;
const PHONE_MAX_DIGITS = 15;

export const INVALID_PHONE_MESSAGE =
  "Le numéro de téléphone n'est pas valide : de 6 à 15 chiffres, avec éventuellement un + au début (espaces, points et tirets acceptés).";

export function isValidPhone(phone: string): boolean {
  if (!PHONE_FORMAT.test(phone)) {
    return false;
  }

  const digits = phone.replace(/\D/g, "").length;
  return digits >= PHONE_MIN_DIGITS && digits <= PHONE_MAX_DIGITS;
}

// Renvoie une erreur 400 précise si le téléphone est rempli mais mal formé.
// Les autres champs gardent le message général de l'appelant.
export function checkPhone(body: unknown): AuthResult | null {
  if (!isRecord(body)) {
    return null;
  }

  const telephone = readText(body.telephone);
  if (telephone && !isValidPhone(telephone)) {
    return { status: 400, body: { error: INVALID_PHONE_MESSAGE } };
  }

  return null;
}

// Champs communs à l'inscription et à la modification du compte (US-08, US-29).
export function parseProfileInput(body: unknown): ProfileInput | null {
  if (!isRecord(body)) {
    return null;
  }

  const nom = readText(body.nom);
  const prenom = readText(body.prenom);
  const pseudo = readText(body.pseudo);
  const email = readText(body.email)?.toLowerCase();
  const telephone = readText(body.telephone);
  const planete = readText(body.planete);
  const district = readText(body.district);
  // Champs facultatifs : absents ou vides → null ; une année saisie doit rester valide.
  const yearGiven = body.anneeNaissance !== undefined && body.anneeNaissance !== null && body.anneeNaissance !== "";
  const anneeNaissance = yearGiven ? readYear(body.anneeNaissance) : null;

  if (
    !nom ||
    !prenom ||
    !pseudo ||
    !email ||
    (telephone !== null && !isValidPhone(telephone)) ||
    !planete ||
    !district ||
    (yearGiven && anneeNaissance === null) ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    pseudo.length < 3 ||
    pseudo.length > 30
  ) {
    return null;
  }

  return {
    nom,
    prenom,
    pseudo,
    email,
    telephone,
    anneeNaissance,
    planete,
    district,
  };
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function readText(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const text = value.trim();
  return text.length > 0 ? text : null;
}

function readYear(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1900 || value > 2100) {
    return null;
  }

  return value;
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password: string, storedPassword: string): boolean {
  const [algorithm, salt, storedHash] = storedPassword.split("$");

  if (algorithm !== "scrypt" || !salt || !storedHash) {
    return false;
  }

  const actualHash = scryptSync(password, salt, 64);
  const expectedHash = Buffer.from(storedHash, "hex");
  return actualHash.length === expectedHash.length && timingSafeEqual(actualHash, expectedHash);
}

export function isUniqueConstraintError(error: unknown): error is Prisma.PrismaClientKnownRequestError {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return false;
  // Turso en ligne ne transmet pas le code SQLite : Prisma renvoie alors une erreur
  // générique (P2039) au lieu de P2002, et seul le message permet de la reconnaître.
  return error.code === "P2002" || error.message.includes("UNIQUE constraint failed");
}

import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { Prisma } from "../src/generated/prisma/client.js";
import { prisma } from "./prisma.js";
import { isSessionSecretConfigured } from "./session.js";

export interface AuthResult {
  status: number;
  body: {
    error?: string;
    user?: AuthUser;
  };
  sessionUser?: {
    userId: number;
    pseudo: string;
  };
}

export interface AuthUser {
  id: number;
  nom: string;
  prenom: string;
  pseudo: string;
  email: string;
  telephone?: string;
  anneeNaissance?: number;
  planete?: string;
  district?: string;
  role?: string;
}

interface RegistrationInput {
  nom: string;
  prenom: string;
  pseudo: string;
  email: string;
  telephone: string;
  anneeNaissance: number;
  planete: string;
  district: string;
  motDePasse: string;
}

export async function registerAccount(body: unknown): Promise<AuthResult> {
  if (!isSessionSecretConfigured()) {
    return {
      status: 503,
      body: { error: "Le service de session n'est pas configuré." },
    };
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
      select: {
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
      },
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
    select: {
      id: true,
      nom: true,
      prenom: true,
      pseudo: true,
      email: true,
    },
  });
}

function parseRegistrationInput(body: unknown): RegistrationInput | null {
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
  const motDePasse = readText(body.motDePasse);
  const anneeNaissance = readYear(body.anneeNaissance);

  if (
    !nom ||
    !prenom ||
    !pseudo ||
    !email ||
    !telephone ||
    !planete ||
    !district ||
    !motDePasse ||
    anneeNaissance === null ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    motDePasse.length < 8 ||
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
    motDePasse,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readText(value: unknown): string | null {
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

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

function verifyPassword(password: string, storedPassword: string): boolean {
  const [algorithm, salt, storedHash] = storedPassword.split("$");

  if (algorithm !== "scrypt" || !salt || !storedHash) {
    return false;
  }

  const actualHash = scryptSync(password, salt, 64);
  const expectedHash = Buffer.from(storedHash, "hex");
  return actualHash.length === expectedHash.length && timingSafeEqual(actualHash, expectedHash);
}

function isUniqueConstraintError(error: unknown): error is Prisma.PrismaClientKnownRequestError {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

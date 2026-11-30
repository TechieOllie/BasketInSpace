import { parseCookie, stringifySetCookie } from "cookie";
import { SignJWT, jwtVerify } from "jose";
import type { IncomingMessage, ServerResponse } from "node:http";

const sessionDurationSeconds = 60 * 60 * 24 * 7;
const sessionCookieName = process.env.VERCEL ? "__Host-bis_session" : "bis_session";

interface SessionClaims {
  userId: number;
  pseudo: string;
}

function getSecret(): Uint8Array {
  const secret = process.env.AUTH_TOKEN_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error("AUTH_TOKEN_SECRET doit contenir au moins 32 caractères.");
  }

  return new TextEncoder().encode(secret);
}

export function isSessionSecretConfigured(): boolean {
  const secret = process.env.AUTH_TOKEN_SECRET;
  return Boolean(secret && secret.length >= 32);
}

export async function setSessionCookie(response: ServerResponse, user: SessionClaims): Promise<void> {
  const token = await new SignJWT({ pseudo: user.pseudo })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(user.userId))
    .setIssuedAt()
    .setExpirationTime(`${sessionDurationSeconds}s`)
    .sign(getSecret());

  // setHeader (et non append, propre à Express) : disponible aussi sur Vercel.
  response.setHeader(
    "Set-Cookie",
    stringifySetCookie({
      name: sessionCookieName,
      value: token,
      httpOnly: true,
      secure: Boolean(process.env.VERCEL),
      sameSite: "lax",
      path: "/",
      maxAge: sessionDurationSeconds,
    }),
  );
}

export function clearSessionCookie(response: ServerResponse): void {
  response.setHeader(
    "Set-Cookie",
    stringifySetCookie({
      name: sessionCookieName,
      value: "",
      httpOnly: true,
      secure: Boolean(process.env.VERCEL),
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    }),
  );
}

export async function readSession(request: IncomingMessage): Promise<SessionClaims | null> {
  const token = parseCookie(request.headers.cookie ?? "")[sessionCookieName];
  if (!token) {
    return null;
  }

  try {
    const { payload } = await jwtVerify(token, getSecret(), { algorithms: ["HS256"] });
    const userId = Number(payload.sub);
    const pseudo = payload.pseudo;

    if (!Number.isSafeInteger(userId) || userId < 1 || typeof pseudo !== "string") {
      return null;
    }

    return { userId, pseudo };
  } catch {
    return null;
  }
}

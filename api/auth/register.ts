import type { Request, Response } from "express";
import { registerAccount } from "../../server/auth.js";
import { setSessionCookie } from "../../server/session.js";

export default async function handler(request: Request, response: Response) {
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    response.status(405).json({ error: "Méthode non autorisée." });
    return;
  }

  const result = await registerAccount(request.body);
  if (result.sessionUser) {
    await setSessionCookie(response, result.sessionUser);
  }
  response.status(result.status).json(result.body);
}

import type { ApiRequest, ApiResponse } from "../../server/http.js";
import { getSessionUser } from "../../server/auth.js";
import { readSession } from "../../server/session.js";

export default async function handler(request: ApiRequest, response: ApiResponse) {
  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    response.status(405).json({ error: "Méthode non autorisée." });
    return;
  }

  const session = await readSession(request);
  if (!session) {
    response.status(401).json({ error: "Session absente ou expirée." });
    return;
  }

  const user = await getSessionUser(session.userId);
  if (!user) {
    response.status(401).json({ error: "Compte introuvable." });
    return;
  }

  response.status(200).json({ user });
}

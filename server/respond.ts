import type { ApiResponse } from "./http.js";
import { clearSessionCookie, setSessionCookie } from "./session.js";

// Résultat d'une action de l'API, commun à Express et à Vercel.
export interface ApiResult {
  status: number;
  body: object;
  sessionUser?: { userId: number; pseudo: string };
  clearSession?: boolean;
}

// Applique les effets sur la session puis envoie la réponse JSON.
export async function sendResult(response: ApiResponse, result: ApiResult): Promise<void> {
  if (result.clearSession) {
    clearSessionCookie(response);
  } else if (result.sessionUser) {
    await setSessionCookie(response, result.sessionUser);
  }
  response.status(result.status).json(result.body);
}

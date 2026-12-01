import type { AuthResult } from "./auth.js";
import type { ApiResponse } from "./http.js";
import { clearSessionCookie, setSessionCookie } from "./session.js";

// Applique les effets sur la session puis envoie la réponse JSON.
export async function sendResult(response: ApiResponse, result: AuthResult): Promise<void> {
  if (result.clearSession) {
    clearSessionCookie(response);
  } else if (result.sessionUser) {
    await setSessionCookie(response, result.sessionUser);
  }
  response.status(result.status).json(result.body);
}

import type { ApiRequest, ApiResponse } from "../../server/http.js";
import { registerAccount } from "../../server/auth.js";
import { setSessionCookie } from "../../server/session.js";

export default async function handler(request: ApiRequest, response: ApiResponse) {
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

import type { ApiRequest, ApiResponse } from "../../server/http.js";
import { clearSessionCookie } from "../../server/session.js";

export default function handler(request: ApiRequest, response: ApiResponse) {
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    response.status(405).json({ error: "Méthode non autorisée." });
    return;
  }

  clearSessionCookie(response);
  response.status(200).json({ status: "ok" });
}

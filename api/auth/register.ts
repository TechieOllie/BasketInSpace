import type { ApiRequest, ApiResponse } from "../../server/http.js";
import { registerAccount } from "../../server/auth.js";
import { sendResult } from "../../server/respond.js";

export default async function handler(request: ApiRequest, response: ApiResponse) {
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    response.status(405).json({ error: "Méthode non autorisée." });
    return;
  }

  await sendResult(response, await registerAccount(request.body));
}

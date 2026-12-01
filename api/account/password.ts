import type { ApiRequest, ApiResponse } from "../../server/http.js";
import { changePassword } from "../../server/account.js";
import { requireUser } from "../../server/guards.js";
import { sendResult } from "../../server/respond.js";

export default async function handler(request: ApiRequest, response: ApiResponse) {
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    response.status(405).json({ error: "Méthode non autorisée." });
    return;
  }

  const user = await requireUser(request, response);
  if (!user) return;

  await sendResult(response, await changePassword(user.id, request.body));
}

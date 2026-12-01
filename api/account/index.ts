import type { ApiRequest, ApiResponse } from "../../server/http.js";
import { deleteAccount, updateProfile } from "../../server/account.js";
import { requireUser } from "../../server/guards.js";
import { sendResult } from "../../server/respond.js";

export default async function handler(request: ApiRequest, response: ApiResponse) {
  if (request.method !== "PATCH" && request.method !== "DELETE") {
    response.setHeader("Allow", "PATCH, DELETE");
    response.status(405).json({ error: "Méthode non autorisée." });
    return;
  }

  const user = await requireUser(request, response);
  if (!user) return;

  const result = request.method === "PATCH"
    ? await updateProfile(user.id, request.body)
    : await deleteAccount(user.id, request.body);
  await sendResult(response, result);
}

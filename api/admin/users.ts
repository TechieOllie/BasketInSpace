import type { ApiRequest, ApiResponse } from "../../server/http.js";
import { listUsers, setUserRole } from "../../server/admin.js";
import { requireAdmin } from "../../server/guards.js";
import { sendResult } from "../../server/respond.js";

export default async function handler(request: ApiRequest, response: ApiResponse) {
  if (request.method !== "GET" && request.method !== "PATCH") {
    response.setHeader("Allow", "GET, PATCH");
    response.status(405).json({ error: "Méthode non autorisée." });
    return;
  }

  const admin = await requireAdmin(request, response);
  if (!admin) return;

  const result = request.method === "GET"
    ? await listUsers()
    : await setUserRole(admin.id, request.body);
  await sendResult(response, result);
}

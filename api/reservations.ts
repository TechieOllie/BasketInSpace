import type { ApiRequest, ApiResponse } from "../server/http.js";
import { requireUser } from "../server/guards.js";
import { cancelReservation, createReservation } from "../server/reservations.js";
import { sendResult } from "../server/respond.js";

export default async function handler(request: ApiRequest, response: ApiResponse) {
  if (request.method !== "POST" && request.method !== "DELETE") {
    response.setHeader("Allow", "POST, DELETE");
    response.status(405).json({ error: "Méthode non autorisée." });
    return;
  }

  const user = await requireUser(request, response);
  if (!user) return;

  const result = request.method === "POST"
    ? await createReservation(user.id, request.body)
    : await cancelReservation(user.id, request.body);
  await sendResult(response, result);
}

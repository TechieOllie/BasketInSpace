import type { ApiRequest, ApiResponse } from "../../server/http.js";
import { createEvent, deleteEvent, updateEvent } from "../../server/events.js";
import { requireAdmin } from "../../server/guards.js";
import { sendResult } from "../../server/respond.js";

const ACTIONS = { POST: createEvent, PATCH: updateEvent, DELETE: deleteEvent };

export default async function handler(request: ApiRequest, response: ApiResponse) {
  const { method } = request;
  if (method !== "POST" && method !== "PATCH" && method !== "DELETE") {
    response.setHeader("Allow", "POST, PATCH, DELETE");
    response.status(405).json({ error: "Méthode non autorisée." });
    return;
  }

  const admin = await requireAdmin(request, response);
  if (!admin) return;

  await sendResult(response, await ACTIONS[method](request.body));
}

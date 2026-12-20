import type { ApiRequest, ApiResponse } from "../server/http.js";
import { listEvents, readEventsFilter } from "../server/events.js";
import { sendResult } from "../server/respond.js";
import { readSession } from "../server/session.js";

export default async function handler(request: ApiRequest, response: ApiResponse) {
  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    response.status(405).json({ error: "Méthode non autorisée." });
    return;
  }

  const filter = readEventsFilter(new URL(request.url ?? "/", "http://localhost").searchParams);
  if (typeof filter === "string") {
    response.status(400).json({ error: filter });
    return;
  }
  const session = await readSession(request);
  await sendResult(response, await listEvents(session?.userId ?? null, filter));
}

// /api/events : lecture publique du calendrier ; création, modification et suppression par un admin,
// ou par un coach pour les événements de ses équipes (US-33, #88).
import type { ApiRequest, ApiResponse } from "../server/http.js";
import { type Actions, dispatch } from "../server/dispatch.js";
import { createEvent, deleteEvent, listEvents, readEventsFilter, updateEvent } from "../server/events.js";
import { type CurrentUser, requireUser } from "../server/guards.js";
import { type ApiResult, sendResult } from "../server/respond.js";
import { readSession } from "../server/session.js";

function forUser(run: (user: CurrentUser, body: unknown) => Promise<ApiResult>) {
  return async (request: ApiRequest, response: ApiResponse) => {
    const user = await requireUser(request, response);
    if (user) await sendResult(response, await run(user, request.body));
  };
}

const ACTIONS: Actions = {
  "": {
    GET: async (request, response) => {
      const filter = readEventsFilter(new URL(request.url ?? "/", "http://localhost").searchParams);
      if (typeof filter === "string") {
        response.status(400).json({ error: filter });
        return;
      }
      const session = await readSession(request);
      await sendResult(response, await listEvents(session?.userId ?? null, filter));
    },
    POST: forUser(createEvent),
    PATCH: forUser(updateEvent),
    DELETE: forUser(deleteEvent),
  },
};

export default async function handler(request: ApiRequest, response: ApiResponse) {
  await dispatch("/api/events", ACTIONS, request, response);
}

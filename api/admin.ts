// /api/admin/users, /api/admin/events et /api/admin/teams, réservés aux admins
import type { ApiRequest, ApiResponse } from "../server/http.js";
import { listUsers, setUserRole } from "../server/admin.js";
import { type Actions, dispatch } from "../server/dispatch.js";
import { createEvent, deleteEvent, updateEvent } from "../server/events.js";
import { requireAdmin } from "../server/guards.js";
import { type ApiResult, sendResult } from "../server/respond.js";
import { createTeam, deleteTeam, renameTeam } from "../server/teams.js";

function forAdmin(run: (adminId: number, body: unknown) => Promise<ApiResult>) {
  return async (request: ApiRequest, response: ApiResponse) => {
    const admin = await requireAdmin(request, response);
    if (admin) await sendResult(response, await run(admin.id, request.body));
  };
}

const ACTIONS: Actions = {
  users: { GET: forAdmin(() => listUsers()), PATCH: forAdmin(setUserRole) },
  events: {
    POST: forAdmin((_adminId, body) => createEvent(body)),
    PATCH: forAdmin((_adminId, body) => updateEvent(body)),
    DELETE: forAdmin((_adminId, body) => deleteEvent(body)),
  },
  teams: {
    POST: forAdmin((_adminId, body) => createTeam(body)),
    PATCH: forAdmin((_adminId, body) => renameTeam(body)),
    DELETE: forAdmin((_adminId, body) => deleteTeam(body)),
  },
};

export default async function handler(request: ApiRequest, response: ApiResponse) {
  await dispatch("/api/admin", ACTIONS, request, response);
}

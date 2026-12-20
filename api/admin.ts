// /api/admin/ suivi de users, events, teams, positions ou scores, réservés aux admins
import type { ApiRequest, ApiResponse } from "../server/http.js";
import { listUsers, setUserRole } from "../server/admin.js";
import { type Actions, dispatch } from "../server/dispatch.js";
import { createEvent, deleteEvent, updateEvent } from "../server/events.js";
import { requireAdmin } from "../server/guards.js";
import { createPosition, deletePosition, renamePosition } from "../server/positions.js";
import { type ApiResult, sendResult } from "../server/respond.js";
import { listPendingScores, setScore } from "../server/scores.js";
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
  positions: {
    POST: forAdmin((_adminId, body) => createPosition(body)),
    PATCH: forAdmin((_adminId, body) => renamePosition(body)),
    DELETE: forAdmin((_adminId, body) => deletePosition(body)),
  },
  scores: {
    GET: forAdmin(() => listPendingScores()),
    PATCH: forAdmin((_adminId, body) => setScore(body)),
  },
};

export default async function handler(request: ApiRequest, response: ApiResponse) {
  await dispatch("/api/admin", ACTIONS, request, response);
}

// /api/clubs (public), et /api/clubs/ suivi de teams, coaches ou owners (gestion d'un club, #87)
// ou players (composition d'une équipe par son coach, #88)
import type { ApiRequest, ApiResponse } from "../server/http.js";
import { createTeam, deleteTeam, renameTeam, setCoaches, setOwner } from "../server/clubAdmin.js";
import { getClubs } from "../server/clubs.js";
import { setPlayer } from "../server/coach.js";
import { type Actions, dispatch } from "../server/dispatch.js";
import { type CurrentUser, requireUser } from "../server/guards.js";
import { type ApiResult, sendResult } from "../server/respond.js";

// Les droits dépendent du club concerné : chaque action les vérifie elle-même.
function forUser(run: (user: CurrentUser, body: unknown) => Promise<ApiResult>) {
  return async (request: ApiRequest, response: ApiResponse) => {
    const user = await requireUser(request, response);
    if (user) await sendResult(response, await run(user, request.body));
  };
}

const ACTIONS: Actions = {
  "": {
    GET: async (request, response) => {
      const { searchParams } = new URL(request.url ?? "/", "http://localhost");
      await sendResult(response, await getClubs(searchParams.get("id")));
    },
  },
  teams: { POST: forUser(createTeam), PATCH: forUser(renameTeam), DELETE: forUser(deleteTeam) },
  coaches: { PUT: forUser(setCoaches) },
  owners: { PATCH: forUser(setOwner) },
  players: { PATCH: forUser(setPlayer) },
};

export default async function handler(request: ApiRequest, response: ApiResponse) {
  await dispatch("/api/clubs", ACTIONS, request, response);
}

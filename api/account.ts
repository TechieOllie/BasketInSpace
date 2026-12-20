// /api/account, et /api/account/ suivi de password, club, team, position ou positions, réservés aux utilisateurs connectés
import type { ApiRequest, ApiResponse } from "../server/http.js";
import { changePassword, deleteAccount, updateProfile } from "../server/account.js";
import { type Actions, dispatch } from "../server/dispatch.js";
import { requireUser } from "../server/guards.js";
import { setClub, setPosition, setTeam } from "../server/membership.js";
import { listPositions } from "../server/positions.js";
import { type ApiResult, sendResult } from "../server/respond.js";

function forUser(run: (userId: number, body: unknown) => Promise<ApiResult>) {
  return async (request: ApiRequest, response: ApiResponse) => {
    const user = await requireUser(request, response);
    if (user) await sendResult(response, await run(user.id, request.body));
  };
}

const ACTIONS: Actions = {
  "": { PATCH: forUser(updateProfile), DELETE: forUser(deleteAccount) },
  password: { POST: forUser(changePassword) },
  club: { PATCH: forUser(setClub) },
  team: { PATCH: forUser(setTeam) },
  position: { PATCH: forUser(setPosition) },
  positions: { GET: forUser(() => listPositions()) },
};

export default async function handler(request: ApiRequest, response: ApiResponse) {
  await dispatch("/api/account", ACTIONS, request, response);
}

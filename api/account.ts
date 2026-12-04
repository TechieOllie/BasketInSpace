// /api/account et /api/account/password, réservés aux utilisateurs connectés
import type { ApiRequest, ApiResponse } from "../server/http.js";
import { changePassword, deleteAccount, updateProfile } from "../server/account.js";
import { type Actions, dispatch } from "../server/dispatch.js";
import { requireUser } from "../server/guards.js";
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
};

export default async function handler(request: ApiRequest, response: ApiResponse) {
  await dispatch("/api/account", ACTIONS, request, response);
}

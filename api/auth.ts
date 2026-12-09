// /api/auth/login, /api/auth/logout, /api/auth/me et /api/auth/register
import type { ApiRequest, ApiResponse } from "../server/http.js";
import { getSessionUser, loginAccount, registerAccount } from "../server/auth.js";
import { type Actions, dispatch } from "../server/dispatch.js";
import { sendResult } from "../server/respond.js";
import { clearSessionCookie, readSession } from "../server/session.js";

const ACTIONS: Actions = {
  login: { POST: async (request, response) => sendResult(response, await loginAccount(request.body)) },
  register: { POST: async (request, response) => sendResult(response, await registerAccount(request.body)) },
  logout: {
    POST: (_request, response) => {
      clearSessionCookie(response);
      response.status(200).json({ status: "ok" });
    },
  },
  me: { GET: readMe },
};

async function readMe(request: ApiRequest, response: ApiResponse) {
  const session = await readSession(request);
  if (!session) {
    response.status(401).json({ error: "Session absente ou expirée." });
    return;
  }

  const user = await getSessionUser(session.userId);
  if (!user) {
    response.status(401).json({ error: "Compte introuvable." });
    return;
  }

  response.status(200).json({ user });
}

export default async function handler(request: ApiRequest, response: ApiResponse) {
  await dispatch("/api/auth", ACTIONS, request, response);
}

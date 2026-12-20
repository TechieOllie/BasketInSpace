// /api/scores : résultats publics (US-20). /api/scores/pending et PATCH /api/scores : matchs sans score
// et saisie, pour l'arbitre du match ou un admin (US-21, US-37, #91).
import type { ApiRequest, ApiResponse } from "../server/http.js";
import { type Actions, dispatch } from "../server/dispatch.js";
import { requireUser } from "../server/guards.js";
import { sendResult } from "../server/respond.js";
import { listPendingScores, listScores, setScore } from "../server/scores.js";

const ACTIONS: Actions = {
  "": {
    GET: async (_request, response) => {
      await sendResult(response, await listScores());
    },
    PATCH: async (request, response) => {
      const user = await requireUser(request, response);
      if (user) await sendResult(response, await setScore(user, request.body));
    },
  },
  pending: {
    GET: async (request, response) => {
      const user = await requireUser(request, response);
      if (user) await sendResult(response, await listPendingScores(user));
    },
  },
};

export default async function handler(request: ApiRequest, response: ApiResponse) {
  await dispatch("/api/scores", ACTIONS, request, response);
}

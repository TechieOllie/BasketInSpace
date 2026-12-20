import type { ApiRequest, ApiResponse } from "../server/http.js";
import { sendResult } from "../server/respond.js";
import { listScores } from "../server/scores.js";

export default async function handler(request: ApiRequest, response: ApiResponse) {
  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    response.status(405).json({ error: "Méthode non autorisée." });
    return;
  }

  await sendResult(response, await listScores());
}

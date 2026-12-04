import type { ApiRequest, ApiResponse } from "../server/http.js";
import { getClubs } from "../server/clubs.js";
import { sendResult } from "../server/respond.js";

export default async function handler(request: ApiRequest, response: ApiResponse) {
  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    response.status(405).json({ error: "Méthode non autorisée." });
    return;
  }

  const { searchParams } = new URL(request.url ?? "/", "http://localhost");
  await sendResult(response, await getClubs(searchParams.get("id")));
}

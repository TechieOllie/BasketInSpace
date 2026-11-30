import type { ApiRequest, ApiResponse } from "../server/http.js";
import { prisma } from "../server/prisma.js";

export default async function handler(_request: ApiRequest, response: ApiResponse) {
  try {
    await prisma.$queryRaw`SELECT 1`;
    response.status(200).json({ status: "ok", database: "connected" });
  } catch (error: unknown) {
    console.error("Échec du test de connexion à la base de données :", error);
    response.status(503).json({ status: "error", database: "unavailable" });
  }
}

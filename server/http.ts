import type { IncomingMessage, ServerResponse } from "node:http";

// Types communs à Express (server/index.ts) et aux fonctions Vercel (api/).
// Vercel n'ajoute que body, status() et json() : n'utilisez pas d'autres
// méthodes propres à Express (append, cookie, etc.) dans ces fichiers.
export type ApiRequest = IncomingMessage & { body?: unknown };

export type ApiResponse = ServerResponse & {
  status(code: number): ApiResponse;
  json(body: unknown): ApiResponse;
};

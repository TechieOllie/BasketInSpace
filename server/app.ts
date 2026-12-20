// Application Express de l'API locale. Démarrée par server/index.ts, et par les tests (tests/),
// qui l'écoutent sur un port libre. Elle sert les fonctions Vercel du dossier api/ telles quelles :
// les routes ne sont écrites qu'une fois, et les tests vérifient le code qui tourne en production.
import "dotenv/config";
import express from "express";
import account from "../api/account.js";
import admin from "../api/admin.js";
import auth from "../api/auth.js";
import clubs from "../api/clubs.js";
import events from "../api/events.js";
import health from "../api/health.js";
import reservations from "../api/reservations.js";
import scores from "../api/scores.js";
import shop from "../api/shop.js";
import type { ApiRequest, ApiResponse } from "./http.js";

type Handler = (request: ApiRequest, response: ApiResponse) => Promise<void>;

export const app = express();

app.use(express.json({ limit: "16kb" }));

// Fonctions qui répondent aussi à /api/<nom>/<action> (voir server/dispatch.ts et les rewrites de vercel.json)
const WITH_ACTIONS: Record<string, Handler> = { account, admin, auth, clubs, events, scores, shop };
// Fonctions qui ne répondent qu'à leur propre adresse
const SINGLE: Record<string, Handler> = { health, reservations };

for (const [name, handler] of Object.entries(WITH_ACTIONS)) {
  app.all(`/api/${name}{/:action}`, (request, response) => handler(request, response));
}
for (const [name, handler] of Object.entries(SINGLE)) {
  app.all(`/api/${name}`, (request, response) => handler(request, response));
}

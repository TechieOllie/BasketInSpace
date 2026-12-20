// Application Express de l'API locale : les mêmes routes que les fonctions Vercel (api/). Démarrée par
// server/index.ts, et par les tests (tests/), qui l'écoutent sur un port libre.
import "dotenv/config";
import express from "express";
import { changePassword, deleteAccount, updateProfile } from "./account.js";
import { listUsers, setUserRole } from "./admin.js";
import { getSessionUser, loginAccount, registerAccount } from "./auth.js";
import { createTeam, deleteTeam, renameTeam, setCoaches, setOwner } from "./clubAdmin.js";
import { getClubs } from "./clubs.js";
import { setPlayer } from "./coach.js";
import { createEvent, deleteEvent, listEvents, readEventsFilter, updateEvent } from "./events.js";
import { requireAdmin, requireUser } from "./guards.js";
import { setClub, setTeam } from "./membership.js";
import { createPosition, deletePosition, listPositions, renamePosition } from "./positions.js";
import { cancelReservation, createReservation } from "./reservations.js";
import { sendResult } from "./respond.js";
import { listPendingScores, listScores, setScore } from "./scores.js";
import {
  createArticle, createCategory, deleteArticle, deleteCategory, listCatalogue, listOrders, listShopForAdmin,
  placeOrder, renameCategory, updateArticle,
} from "./shop.js";
import { clearSessionCookie, readSession } from "./session.js";

export const app = express();

app.use(express.json({ limit: "16kb" }));

app.get("/api/health", (_request, response) => {
  response.json({ status: "ok" });
});

app.post("/api/auth/register", async (request, response) => {
  await sendResult(response, await registerAccount(request.body));
});

app.post("/api/auth/login", async (request, response) => {
  await sendResult(response, await loginAccount(request.body));
});

app.get("/api/auth/me", async (request, response) => {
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
});

app.post("/api/auth/logout", (_request, response) => {
  clearSessionCookie(response);
  response.status(200).json({ status: "ok" });
});

// Compte de l'utilisateur connecté (US-29)
app.patch("/api/account", async (request, response) => {
  const user = await requireUser(request, response);
  if (user) await sendResult(response, await updateProfile(user.id, request.body));
});

app.delete("/api/account", async (request, response) => {
  const user = await requireUser(request, response);
  if (user) await sendResult(response, await deleteAccount(user.id, request.body));
});

app.post("/api/account/password", async (request, response) => {
  const user = await requireUser(request, response);
  if (user) await sendResult(response, await changePassword(user.id, request.body));
});

// Club de l'utilisateur connecté, qui peut aussi quitter son équipe (US-26)
app.patch("/api/account/club", async (request, response) => {
  const user = await requireUser(request, response);
  if (user) await sendResult(response, await setClub(user.id, request.body));
});

app.patch("/api/account/team", async (request, response) => {
  const user = await requireUser(request, response);
  if (user) await sendResult(response, await setTeam(user.id, request.body));
});

app.get("/api/account/positions", async (request, response) => {
  const user = await requireUser(request, response);
  if (user) await sendResult(response, await listPositions());
});

// Administration (US-10) : vérifiée côté serveur par requireAdmin.
app.get("/api/admin/users", async (request, response) => {
  const admin = await requireAdmin(request, response);
  if (admin) await sendResult(response, await listUsers());
});

app.patch("/api/admin/users", async (request, response) => {
  const admin = await requireAdmin(request, response);
  if (admin) await sendResult(response, await setUserRole(admin.id, request.body));
});

app.post("/api/admin/positions", async (request, response) => {
  const admin = await requireAdmin(request, response);
  if (admin) await sendResult(response, await createPosition(request.body));
});

app.patch("/api/admin/positions", async (request, response) => {
  const admin = await requireAdmin(request, response);
  if (admin) await sendResult(response, await renamePosition(request.body));
});

app.delete("/api/admin/positions", async (request, response) => {
  const admin = await requireAdmin(request, response);
  if (admin) await sendResult(response, await deletePosition(request.body));
});

// Boutique, gérée par les admins (US-14, #85)
app.get("/api/admin/articles", async (request, response) => {
  const admin = await requireAdmin(request, response);
  if (admin) await sendResult(response, await listShopForAdmin());
});

app.post("/api/admin/articles", async (request, response) => {
  const admin = await requireAdmin(request, response);
  if (admin) await sendResult(response, await createArticle(request.body));
});

app.patch("/api/admin/articles", async (request, response) => {
  const admin = await requireAdmin(request, response);
  if (admin) await sendResult(response, await updateArticle(request.body));
});

app.delete("/api/admin/articles", async (request, response) => {
  const admin = await requireAdmin(request, response);
  if (admin) await sendResult(response, await deleteArticle(request.body));
});

app.post("/api/admin/categories", async (request, response) => {
  const admin = await requireAdmin(request, response);
  if (admin) await sendResult(response, await createCategory(request.body));
});

app.patch("/api/admin/categories", async (request, response) => {
  const admin = await requireAdmin(request, response);
  if (admin) await sendResult(response, await renameCategory(request.body));
});

app.delete("/api/admin/categories", async (request, response) => {
  const admin = await requireAdmin(request, response);
  if (admin) await sendResult(response, await deleteCategory(request.body));
});

// Boutique : catalogue public (US-12), commandes de l'utilisateur connecté (US-13)
app.get("/api/shop", async (_request, response) => {
  await sendResult(response, await listCatalogue());
});

app.get("/api/shop/orders", async (request, response) => {
  const user = await requireUser(request, response);
  if (user) await sendResult(response, await listOrders(user.id));
});

app.post("/api/shop/orders", async (request, response) => {
  const user = await requireUser(request, response);
  if (user) await sendResult(response, await placeOrder(user.id, request.body));
});

// Résultats des matchs, publics (US-20)
app.get("/api/scores", async (_request, response) => {
  await sendResult(response, await listScores());
});

// Saisie des scores (US-21, US-37) : l'arbitre du match, ou un admin.
app.get("/api/scores/pending", async (request, response) => {
  const user = await requireUser(request, response);
  if (user) await sendResult(response, await listPendingScores(user));
});

app.patch("/api/scores", async (request, response) => {
  const user = await requireUser(request, response);
  if (user) await sendResult(response, await setScore(user, request.body));
});

// Calendrier, public : la session sert seulement à signaler les événements réservés.
app.get("/api/events", async (request, response) => {
  const filter = readEventsFilter(new URL(request.url, "http://localhost").searchParams);
  if (typeof filter === "string") {
    response.status(400).json({ error: filter });
    return;
  }
  const session = await readSession(request);
  await sendResult(response, await listEvents(session?.userId ?? null, filter));
});

// Planification (US-17, US-33) : un admin, ou un coach pour les événements de ses équipes.
app.post("/api/events", async (request, response) => {
  const user = await requireUser(request, response);
  if (user) await sendResult(response, await createEvent(user, request.body));
});

app.patch("/api/events", async (request, response) => {
  const user = await requireUser(request, response);
  if (user) await sendResult(response, await updateEvent(user, request.body));
});

app.delete("/api/events", async (request, response) => {
  const user = await requireUser(request, response);
  if (user) await sendResult(response, await deleteEvent(user, request.body));
});

// Clubs, publics : la liste, ou un seul club avec ?id=
app.get("/api/clubs", async (request, response) => {
  const { searchParams } = new URL(request.url, "http://localhost");
  await sendResult(response, await getClubs(searchParams.get("id")));
});

// Gestion d'un club (#87) : chaque action vérifie les droits sur le club concerné.
app.post("/api/clubs/teams", async (request, response) => {
  const user = await requireUser(request, response);
  if (user) await sendResult(response, await createTeam(user, request.body));
});

app.patch("/api/clubs/teams", async (request, response) => {
  const user = await requireUser(request, response);
  if (user) await sendResult(response, await renameTeam(user, request.body));
});

app.delete("/api/clubs/teams", async (request, response) => {
  const user = await requireUser(request, response);
  if (user) await sendResult(response, await deleteTeam(user, request.body));
});

app.put("/api/clubs/coaches", async (request, response) => {
  const user = await requireUser(request, response);
  if (user) await sendResult(response, await setCoaches(user, request.body));
});

app.patch("/api/clubs/owners", async (request, response) => {
  const user = await requireUser(request, response);
  if (user) await sendResult(response, await setOwner(user, request.body));
});

// Composition d'une équipe par son coach (#88) : équipe ou poste d'un joueur.
app.patch("/api/clubs/players", async (request, response) => {
  const user = await requireUser(request, response);
  if (user) await sendResult(response, await setPlayer(user, request.body));
});

// Réservations de l'utilisateur connecté (US-18, US-19)
app.post("/api/reservations", async (request, response) => {
  const user = await requireUser(request, response);
  if (user) await sendResult(response, await createReservation(user.id, request.body));
});

app.delete("/api/reservations", async (request, response) => {
  const user = await requireUser(request, response);
  if (user) await sendResult(response, await cancelReservation(user.id, request.body));
});

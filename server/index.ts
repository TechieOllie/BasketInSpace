import "dotenv/config";
import express from "express";
import { getSessionUser, loginAccount, registerAccount } from "./auth.js";
import { prisma } from "./prisma.js";
import { clearSessionCookie, readSession, setSessionCookie } from "./session.js";

const app = express();
const port = Number(process.env.PORT ?? 3001);

app.use(express.json({ limit: "16kb" }));

app.get("/api/health", (_request, response) => {
  response.json({ status: "ok" });
});

app.post("/api/auth/register", async (request, response) => {
  const result = await registerAccount(request.body);
  if (result.sessionUser) {
    await setSessionCookie(response, result.sessionUser);
  }
  response.status(result.status).json(result.body);
});

app.post("/api/auth/login", async (request, response) => {
  const result = await loginAccount(request.body);
  if (result.sessionUser) {
    await setSessionCookie(response, result.sessionUser);
  }
  response.status(result.status).json(result.body);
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

const server = app.listen(port, () => {
  console.log(`API BasketInSpace disponible sur http://localhost:${port}`);
});

const closeServer = async () => {
  server.close();
  await prisma.$disconnect();
};

process.once("SIGINT", closeServer);
process.once("SIGTERM", closeServer);

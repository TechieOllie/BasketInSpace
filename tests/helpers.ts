// Outils des tests : l'API locale (server/app.ts) sur un port libre, des comptes connectés, et des
// données créées directement en base quand elles ne sont pas le sujet du test.
import { once } from "node:events";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import type { Role } from "../src/generated/prisma/client.js";
import { app } from "../server/app.js";
import { prisma } from "../server/prisma.js";

export { prisma };

let server: Server | null = null;
let baseUrl = "";

export async function startApi() {
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

export async function stopApi() {
  server?.close();
  await prisma.$disconnect();
}

export interface Reply {
  status: number;
  // Corps JSON de la réponse : chaque test lit les champs qu'il attend.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  body: any;
}

/** Un visiteur, ou un compte connecté quand il a un cookie de session. */
export class Client {
  cookie = "";
  id = 0;

  async call(method: string, path: string, body?: unknown): Promise<Reply> {
    const response = await fetch(baseUrl + path, {
      method,
      headers: { "content-type": "application/json", ...(this.cookie ? { cookie: this.cookie } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const session = response.headers.getSetCookie().find((cookie) => cookie.includes("session="));
    if (session) this.cookie = session.split(";")[0];
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : null };
  }

  get = (path: string) => this.call("GET", path);
  post = (path: string, body?: unknown) => this.call("POST", path, body);
  put = (path: string, body?: unknown) => this.call("PUT", path, body);
  patch = (path: string, body?: unknown) => this.call("PATCH", path, body);
  delete = (path: string, body?: unknown) => this.call("DELETE", path, body);
}

let counter = 0;
/** Un nom court et unique : les fichiers partagent la même base. */
export function unique(prefix: string): string {
  counter += 1;
  return `${prefix}${Date.now().toString(36)}${counter}`.slice(0, 30);
}

/** Un compte inscrit et connecté par l'API, avec éventuellement un rôle et un club posés en base. */
export async function signUp(options: { role?: Role; clubId?: number; equipeId?: number } = {}): Promise<Client> {
  const client = new Client();
  const pseudo = unique("u");
  const reply = await client.post("/api/auth/register", {
    nom: "Test", prenom: "Compte", pseudo, email: `${pseudo}@test.fr`,
    planete: "Mars", district: "Nord", motDePasse: "Motdepasse123!",
  });
  if (reply.status !== 201 && reply.status !== 200) throw new Error(`Inscription refusée : ${JSON.stringify(reply.body)}`);
  if (!client.cookie) {
    await client.post("/api/auth/login", { email: pseudo, motDePasse: "Motdepasse123!" });
  }
  const user = await prisma.user.update({
    where: { pseudo },
    data: { role: options.role, clubId: options.clubId, equipeId: options.equipeId },
  });
  client.id = user.id;
  return client;
}

export async function createClub() {
  return prisma.club.create({
    data: { nom: unique("Club"), logoUrl: "", planete: "Lune", district: "Mer", description: "Club de test" },
  });
}

export async function createTeam(clubId: number) {
  return prisma.equipe.create({ data: { nom: unique("Équipe"), clubId } });
}

export async function createVenue() {
  return prisma.lieu.create({ data: { nom: unique("Lieu"), planete: "Lune", district: "Mer" } });
}

const HOUR = 60 * 60 * 1000;

/** Un événement en base, dans `hoursFromNow` heures (négatif : passé), d'une heure et demie. */
export async function createEvent(options: {
  type: "ENTRAINEMENT" | "MATCH";
  homeClubId: number;
  awayClubId?: number;
  homeTeamId?: number;
  awayTeamId?: number;
  hoursFromNow: number;
  capacity?: number;
  refereeId?: number;
}) {
  const venue = await createVenue();
  const start = new Date(Date.now() + options.hoursFromNow * HOUR);
  return prisma.evenement.create({
    data: {
      type: options.type,
      titre: unique("Événement"),
      debut: start,
      fin: new Date(start.getTime() + 1.5 * HOUR),
      capacite: options.capacity ?? 10,
      lieuId: venue.id,
      clubHoteId: options.homeClubId,
      clubInviteId: options.awayClubId,
      equipeHoteId: options.homeTeamId,
      equipeInviteId: options.awayTeamId,
      arbitreId: options.refereeId,
    },
  });
}

/** Le corps d'un événement pour POST /api/events, dans `daysFromNow` jours. */
export function eventBody(options: {
  type: "training" | "match";
  clubIds: number[];
  teamIds: (number | null)[];
  venueId: number;
  daysFromNow?: number;
}) {
  const start = new Date(Date.now() + (options.daysFromNow ?? 7) * 24 * HOUR);
  return {
    type: options.type,
    title: options.type === "training" ? "Entraînement de test" : "",
    start: start.toISOString(),
    end: new Date(start.getTime() + 1.5 * HOUR).toISOString(),
    capacity: 10,
    clubIds: options.clubIds,
    teamIds: options.teamIds,
    venueId: options.venueId,
  };
}

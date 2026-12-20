// Événements du calendrier (US-15) et leur gestion (US-17, #54) par les admins, ou par les coachs
// pour les événements de leurs équipes (US-33, #88). createEvent, updateEvent et deleteEvent sont
// appelées après requireUser et vérifient elles-mêmes ces droits.
import type { ClubEvent, EventsData } from "../src/shared/events.js";
import type { Prisma } from "../src/generated/prisma/client.js";
import { isRecord, isUniqueConstraintError, readText } from "./auth.js";
import { canCoach, type CurrentUser } from "./guards.js";
import { prisma } from "./prisma.js";
import type { ApiResult } from "./respond.js";

const MAX_CAPACITY = 100_000;
const UTC_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?Z$/;

interface EventInput {
  type: "ENTRAINEMENT" | "MATCH";
  title: string | null;
  description: string | null;
  start: Date;
  end: Date;
  capacity: number;
  homeClubId: number;
  awayClubId: number | null;
  homeTeamId: number | null;
  awayTeamId: number | null;
  venue: { id: number } | { nom: string; planete: string; district: string };
}

/** Une grille de mois couvre 42 jours : au-delà, la demande ne correspond à aucun écran. */
const MAX_RANGE_DAYS = 62;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Événements demandés (TP5 Green IT) : le serveur ne renvoie que ce que l'écran affiche.
 * - range : la période visible du calendrier (?from=…&to=…, en ISO UTC) ;
 * - reservation : les événements à venir et les réservations passées de l'utilisateur ;
 * - one : un seul événement (?id=…), ouvert depuis la page d'un club (#67) ;
 * - all : sans paramètre, tout (compatibilité).
 */
export type EventsFilter =
  | { kind: "all" }
  | { kind: "range"; from: Date; to: Date }
  | { kind: "reservation" }
  | { kind: "one"; id: number };

export function readEventsFilter(searchParams: URLSearchParams): EventsFilter | string {
  if (searchParams.get("scope") === "reservation") return { kind: "reservation" };
  const id = searchParams.get("id");
  if (id !== null) return /^[1-9]\d{0,8}$/.test(id) ? { kind: "one", id: Number(id) } : "Événement invalide.";
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  if (from === null && to === null) return { kind: "all" };
  if (from === null || to === null || !UTC_DATE.test(from) || !UTC_DATE.test(to)) {
    return "Période invalide : from et to sont attendus au format ISO UTC.";
  }
  const range = { kind: "range" as const, from: new Date(from), to: new Date(to) };
  const span = range.to.getTime() - range.from.getTime();
  if (span <= 0 || span > MAX_RANGE_DAYS * DAY_MS) return "Période invalide.";
  return range;
}

function toWhere(filter: EventsFilter, userId: number | null): Prisma.EvenementWhereInput {
  if (filter.kind === "range") return { debut: { lt: filter.to }, fin: { gt: filter.from } };
  if (filter.kind === "one") return { id: filter.id };
  if (filter.kind === "reservation") {
    const upcoming = { debut: { gt: new Date() } };
    return userId === null ? upcoming : { OR: [upcoming, { reservations: { some: { userId } } }] };
  }
  return {};
}

export async function listEvents(userId: number | null, filter: EventsFilter = { kind: "all" }): Promise<ApiResult> {
  try {
    const inCalendar = filter.kind === "range" || filter.kind === "all";
    const [rows, clubs, teams, venues, mine, viewer] = await Promise.all([
      prisma.evenement.findMany({
        where: toWhere(filter, userId),
        include: {
          lieu: true,
          equipeHote: { select: { id: true, nom: true } },
          equipeInvite: { select: { id: true, nom: true } },
          arbitre: { select: { id: true, pseudo: true } },
          _count: { select: { reservations: true } },
        },
        orderBy: { debut: "asc" },
      }),
      prisma.club.findMany({ orderBy: { nom: "asc" } }),
      inCalendar ? prisma.equipe.findMany({ orderBy: { nom: "asc" } }) : [],
      // Les lieux ne servent qu'au formulaire des admins, absent du détail seul.
      filter.kind === "one" ? [] : prisma.lieu.findMany({ orderBy: { nom: "asc" } }),
      userId === null
        ? []
        : prisma.reservation.findMany({ where: { userId }, select: { evenementId: true } }),
      userId === null
        ? null
        : prisma.user.findUnique({
          where: { id: userId },
          select: { role: true, entraine: { select: { equipe: { select: { id: true, clubId: true } } } } },
        }),
    ]);
    const reservedIds = new Set(mine.map((r) => r.evenementId));
    const signups = await readSignups(rows, viewer);

    const body: EventsData = {
      events: rows.map((row): ClubEvent => ({
        id: row.id,
        type: row.type === "MATCH" ? "match" : "training",
        title: row.titre,
        start: row.debut.toISOString(),
        end: row.fin.toISOString(),
        venue: toPlace(row.lieu),
        clubIds: row.clubInviteId === null ? [row.clubHoteId] : [row.clubHoteId, row.clubInviteId],
        teams: (row.clubInviteId === null ? [row.equipeHote] : [row.equipeHote, row.equipeInvite])
          .map((team) => team && { id: team.id, name: team.nom }),
        description: row.description,
        capacity: row.capacite,
        spotsLeft: Math.max(0, row.capacite - row._count.reservations),
        reserved: reservedIds.has(row.id),
        referee: row.arbitre,
        ...(signups.has(row.id) ? { signups: signups.get(row.id) } : {}),
      })),
      clubs: clubs.map(toPlace),
      teams: teams.map((team) => ({ id: team.id, name: team.nom, clubId: team.clubId })),
      venues: venues.map(toPlace),
    };
    return { status: 200, body };
  } catch (error: unknown) {
    console.error("Erreur lors de la lecture des événements :", error);
    return { status: 500, body: { error: "Impossible de lire les événements." } };
  }
}

const NOT_YOUR_EVENT = "Un coach ne planifie que les entraînements et les matchs de ses équipes.";

/** Un admin, ou un coach d'une des équipes de l'événement. */
function canPlan(user: CurrentUser, teamIds: (number | null)[]): boolean {
  return teamIds.some((teamId) => canCoach(user, teamId));
}

/**
 * Joueurs inscrits aux entraînements (US-34), pour leur coach seulement : celui de l'équipe, ou
 * d'une équipe du club pour un entraînement de tout le club. Un admin les voit tous.
 */
async function readSignups(
  rows: { id: number; type: string; clubHoteId: number; equipeHoteId: number | null }[],
  viewer: { role: string; entraine: { equipe: { id: number; clubId: number } }[] } | null,
): Promise<Map<number, string[]>> {
  if (!viewer) return new Map();
  const teams = new Set(viewer.entraine.map((coached) => coached.equipe.id));
  const clubs = new Set(viewer.entraine.map((coached) => coached.equipe.clubId));
  const ids = rows
    .filter((row) => row.type === "ENTRAINEMENT")
    .filter((row) => viewer.role === "ADMIN" ||
      (row.equipeHoteId === null ? clubs.has(row.clubHoteId) : teams.has(row.equipeHoteId)))
    .map((row) => row.id);
  if (ids.length === 0) return new Map();

  const found = await prisma.reservation.findMany({
    where: { evenementId: { in: ids } },
    select: { evenementId: true, user: { select: { pseudo: true } } },
    orderBy: { user: { pseudo: "asc" } },
  });
  const byEvent = new Map(ids.map((id): [number, string[]] => [id, []]));
  for (const signup of found) byEvent.get(signup.evenementId)?.push(signup.user.pseudo);
  return byEvent;
}

export async function createEvent(user: CurrentUser, body: unknown): Promise<ApiResult> {
  const input = parseEventInput(body);
  if (typeof input === "string") return { status: 400, body: { error: input } };
  if (!canPlan(user, [input.homeTeamId, input.awayTeamId])) return { status: 403, body: { error: NOT_YOUR_EVENT } };

  try {
    const teamError = await checkTeams(input);
    if (teamError) return { status: 400, body: { error: teamError } };
    const data = await toEventData(input);
    // L'arbitre d'un match est tiré au sort à sa création (#91), dans la même transaction.
    const created = await prisma.$transaction(async (tx) => {
      const refereeId = input.type === "MATCH" ? await drawReferee(tx, input.start, input.end) : null;
      return tx.evenement.create({
        data: { ...data, ...(refereeId === null ? {} : { arbitre: { connect: { id: refereeId } } }) },
        select: { id: true },
      });
    });
    return { status: 201, body: { id: created.id } };
  } catch (error: unknown) {
    return saveError(error);
  }
}

export async function updateEvent(user: CurrentUser, body: unknown): Promise<ApiResult> {
  const id = readEventId(body);
  if (id === null) return { status: 400, body: { error: "Événement invalide." } };
  const input = parseEventInput(body);
  if (typeof input === "string") return { status: 400, body: { error: input } };

  try {
    const current = await prisma.evenement.findUnique({
      where: { id },
      select: { type: true, equipeHoteId: true, equipeInviteId: true, _count: { select: { reservations: true } } },
    });
    if (!current) return { status: 404, body: { error: "Événement introuvable." } };
    // Le coach doit l'être de l'événement avant la modification, et après.
    if (
      !canPlan(user, [current.equipeHoteId, current.equipeInviteId]) ||
      !canPlan(user, [input.homeTeamId, input.awayTeamId])
    ) {
      return { status: 403, body: { error: NOT_YOUR_EVENT } };
    }

    const booked = current._count.reservations;
    if (input.capacity < booked) {
      return {
        status: 409,
        body: { error: `${booked} place(s) déjà réservée(s) : la capacité ne peut pas être inférieure.` },
      };
    }

    const teamError = await checkTeams(input);
    if (teamError) return { status: 400, body: { error: teamError } };

    const data = {
      ...await toEventData(input),
      // Une équipe non précisée remplace celle qui était enregistrée.
      ...(input.homeTeamId === null ? { equipeHote: { disconnect: true } } : {}),
      ...(input.awayTeamId === null ? { equipeInvite: { disconnect: true } } : {}),
    };
    // Les réservations qui ne correspondent plus à l'événement sont retirées : les inscriptions
    // d'un entraînement devenu match, ou des joueurs qui ne sont pas de sa nouvelle équipe ou de son
    // club (#89) ; pour un match, les places des joueurs de ses équipes, qui ne sont pas spectateurs (#90).
    const playingTeams = [input.homeTeamId, input.awayTeamId].filter((teamId) => teamId !== null);
    const stale: Prisma.ReservationWhereInput = input.type === "MATCH"
      ? current.type === "ENTRAINEMENT"
        ? { evenementId: id }
        : { evenementId: id, user: { equipeId: { in: playingTeams } } }
      : {
        evenementId: id,
        NOT: { user: { clubId: input.homeClubId, ...(input.homeTeamId === null ? {} : { equipeId: input.homeTeamId }) } },
      };
    // L'arbitre reste sur le match quand ses équipes ou sa date changent (#91) ; un entraînement devenu
    // match reçoit le sien, tiré au sort comme à la création.
    const refereeId = input.type === "MATCH" && current.type === "ENTRAINEMENT"
      ? await drawReferee(prisma, input.start, input.end, id)
      : null;
    await prisma.$transaction([
      prisma.evenement.update({
        where: { id },
        data: input.awayClubId === null
          // Un entraînement n'a ni adversaire, ni score, ni arbitre.
          ? { ...data, clubInvite: { disconnect: true }, arbitre: { disconnect: true }, scoreHote: null, scoreInvite: null }
          : { ...data, ...(refereeId === null ? {} : { arbitre: { connect: { id: refereeId } } }) },
      }),
      prisma.reservation.deleteMany({ where: stale }),
    ]);
    return { status: 200, body: { id } };
  } catch (error: unknown) {
    return saveError(error);
  }
}

// Les réservations de l'événement sont supprimées en cascade (voir le schéma).
export async function deleteEvent(user: CurrentUser, body: unknown): Promise<ApiResult> {
  const id = readEventId(body);
  if (id === null) return { status: 400, body: { error: "Événement invalide." } };

  try {
    // Pour un coach, la condition sur les équipes fait partie de la suppression elle-même.
    const coached = user.entraine.map((team) => team.equipeId);
    const { count } = await prisma.evenement.deleteMany({
      where: user.role === "ADMIN"
        ? { id }
        : { id, OR: [{ equipeHoteId: { in: coached } }, { equipeInviteId: { in: coached } }] },
    });
    if (count === 0) {
      const exists = await prisma.evenement.findUnique({ where: { id }, select: { id: true } });
      return exists
        ? { status: 403, body: { error: NOT_YOUR_EVENT } }
        : { status: 404, body: { error: "Événement introuvable." } };
    }
    return { status: 200, body: {} };
  } catch (error: unknown) {
    console.error("Erreur lors de la suppression de l'événement :", error);
    return { status: 500, body: { error: "Impossible de supprimer l'événement." } };
  }
}

export function readEventId(body: unknown): number | null {
  return isRecord(body) ? readId(body.id) : null;
}

export function readId(value: unknown): number | null {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0 ? value : null;
}

// Renvoie les données validées, ou le message d'erreur à afficher.
function parseEventInput(body: unknown): EventInput | string {
  if (!isRecord(body)) return "Les informations de l'événement sont invalides.";

  if (body.type !== "training" && body.type !== "match") return "Choisissez entraînement ou match.";
  const isMatch = body.type === "match";

  const title = readText(body.title);
  if (!title && !isMatch) return "Le titre est obligatoire.";
  if (title && title.length > 100) return "Le titre ne doit pas dépasser 100 caractères.";
  const description = readText(body.description);
  if (description && description.length > 1000) return "La description ne doit pas dépasser 1000 caractères.";

  const start = readDate(body.start);
  const end = readDate(body.end);
  if (!start || !end) return "Les dates de début et de fin sont obligatoires.";
  if (end <= start) return "La fin doit être après le début.";

  const { capacity } = body;
  if (typeof capacity !== "number" || !Number.isInteger(capacity) || capacity < 1 || capacity > MAX_CAPACITY) {
    return `La capacité doit être comprise entre 1 et ${MAX_CAPACITY}.`;
  }

  const clubIds = Array.isArray(body.clubIds) ? body.clubIds.map(readId) : [];
  const [homeClubId, awayClubId = null] = clubIds;
  if (!homeClubId || clubIds.length !== (isMatch ? 2 : 1) || clubIds.includes(null)) {
    return isMatch ? "Un match oppose deux équipes." : "Un entraînement concerne un seul club.";
  }
  if (homeClubId === awayClubId) return "Un match oppose deux équipes de clubs différents.";

  // Dans le même ordre que clubIds. Obligatoires pour un match, facultatives pour un entraînement.
  const given: unknown[] = Array.isArray(body.teamIds) ? body.teamIds : [];
  const teamIds = clubIds.map((_club, index) => readId(given[index]));
  if (given.length > clubIds.length || given.some((value) => value !== null && readId(value) === null)) {
    return "Équipe invalide.";
  }
  if (isMatch && teamIds.includes(null)) return "Choisissez les deux équipes du match.";
  const [homeTeamId, awayTeamId = null] = teamIds;

  const venue = readVenue(body);
  if (!venue) return "Choisissez un lieu, ou donnez le nom, la planète et le district du nouveau.";

  return {
    type: isMatch ? "MATCH" : "ENTRAINEMENT",
    title, description, start, end, capacity, homeClubId, awayClubId, homeTeamId, awayTeamId, venue,
  };
}

/**
 * Un arbitre au hasard parmi ceux qui n'arbitrent pas déjà un match qui chevauche ce créneau (#91),
 * ou null s'il n'y en a aucun : le match est alors créé sans arbitre, et un admin saisira son score.
 */
async function drawReferee(
  db: Pick<typeof prisma, "user">,
  start: Date,
  end: Date,
  exceptEventId?: number,
): Promise<number | null> {
  const free = await db.user.findMany({
    where: {
      role: "ARBITRE",
      arbitrages: {
        none: {
          type: "MATCH", debut: { lt: end }, fin: { gt: start },
          ...(exceptEventId === undefined ? {} : { id: { not: exceptEventId } }),
        },
      },
    },
    select: { id: true },
  });
  return free.length === 0 ? null : free[Math.floor(Math.random() * free.length)].id;
}

// Chaque équipe doit appartenir au club qui joue de son côté.
async function checkTeams(input: EventInput): Promise<string | null> {
  const sides = [[input.homeTeamId, input.homeClubId], [input.awayTeamId, input.awayClubId]]
    .filter(([teamId]) => teamId !== null);
  if (sides.length === 0) return null;

  const teams = await prisma.equipe.findMany({
    where: { OR: sides.map(([id, clubId]) => ({ id: id ?? 0, clubId: clubId ?? 0 })) },
    select: { id: true },
  });
  return teams.length === sides.length ? null : "Cette équipe n'existe plus ou n'appartient pas à ce club.";
}

// Un lieu existant (venueId) ou un nouveau (newVenue), créé avec l'événement.
function readVenue(body: Record<string, unknown>): EventInput["venue"] | null {
  const id = readId(body.venueId);
  if (id !== null) return { id };
  if (!isRecord(body.newVenue)) return null;

  const nom = readText(body.newVenue.name);
  const planete = readText(body.newVenue.planet);
  const district = readText(body.newVenue.district);
  if (!nom || !planete || !district || [nom, planete, district].some((t) => t.length > 100)) return null;
  return { nom, planete, district };
}

// Le fuseau (Z) est exigé : sans lui, la date dépendrait de l'heure du serveur.
function readDate(value: unknown): Date | null {
  if (typeof value !== "string" || !UTC_DATE.test(value)) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

async function toEventData(input: EventInput) {
  return {
    type: input.type,
    titre: input.title ?? await matchTitle(input),
    description: input.description,
    debut: input.start,
    fin: input.end,
    capacite: input.capacity,
    clubHote: { connect: { id: input.homeClubId } },
    ...(input.awayClubId === null ? {} : { clubInvite: { connect: { id: input.awayClubId } } }),
    ...(input.homeTeamId === null ? {} : { equipeHote: { connect: { id: input.homeTeamId } } }),
    ...(input.awayTeamId === null ? {} : { equipeInvite: { connect: { id: input.awayTeamId } } }),
    lieu: "id" in input.venue ? { connect: input.venue } : { create: input.venue },
  } satisfies Prisma.EvenementCreateInput;
}

async function matchTitle({ homeClubId, awayClubId }: EventInput): Promise<string> {
  const clubs = await prisma.club.findMany({ where: { id: { in: [homeClubId, awayClubId ?? homeClubId] } } });
  const nameOf = (id: number | null) => clubs.find((club) => club.id === id)?.nom ?? "?";
  return `${nameOf(homeClubId)} vs ${nameOf(awayClubId)}`;
}

function toPlace(row: { id: number; nom: string; planete: string; district: string }) {
  return { id: row.id, name: row.nom, planet: row.planete, district: row.district };
}

function saveError(error: unknown): ApiResult {
  // Le nom d'un lieu est le seul champ unique.
  if (isUniqueConstraintError(error)) {
    return { status: 409, body: { error: "Un lieu porte déjà ce nom : choisissez-le dans la liste." } };
  }
  if (isRecord(error) && error.code === "P2025") {
    return { status: 400, body: { error: "Le club, l'équipe, le lieu ou l'événement n'existe plus." } };
  }
  console.error("Erreur lors de l'enregistrement de l'événement :", error);
  return { status: 500, body: { error: "Impossible d'enregistrer l'événement." } };
}

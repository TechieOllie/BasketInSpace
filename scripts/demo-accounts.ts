// Comptes de démonstration, un par rôle (voir le README, « Comptes de démonstration »).
// Usage : npm run db:demo (après npm run db:seed, qui crée le club et les équipes utilisés ici)
// Chaque lancement crée les comptes absents et remet les autres dans leur état de démonstration :
// mot de passe, rôle, club, équipe, poste et équipes entraînées. Utile si quelqu'un les a modifiés.
// Le compte admin n'est créé que si DEMO_ADMIN_PASSWORD est défini : son mot de passe ne doit pas
// être publié, car le dépôt est public.
import { hashPassword } from "../server/auth.js";
import { prisma } from "../server/prisma.js";
import type { Role } from "../src/generated/prisma/client.js";

/** Mot de passe des comptes publiés dans le README (tous sauf l'admin). */
const DEMO_PASSWORD = "demo-basket-2026";
const CLUB = "BasketInSpace";
const EQUIPE = "Apogée";
const POSTE = "Meneur";

type Account = {
  pseudo: string;
  nom: string;
  role: Role;
  /** Membre du club de démonstration */
  club?: boolean;
  proprietaire?: boolean;
  /** Joueur de l'équipe de démonstration */
  joueur?: boolean;
  coach?: boolean;
};

const ACCOUNTS: Account[] = [
  { pseudo: "demo-admin", nom: "Admin", role: "ADMIN" },
  { pseudo: "demo-arbitre", nom: "Arbitre", role: "ARBITRE" },
  { pseudo: "demo-proprio", nom: "Propriétaire", role: "USER", club: true, proprietaire: true },
  { pseudo: "demo-coach", nom: "Coach", role: "USER", club: true, coach: true },
  { pseudo: "demo-joueur", nom: "Joueur", role: "USER", club: true, joueur: true },
  { pseudo: "demo-membre", nom: "Membre", role: "USER", club: true },
  { pseudo: "demo-inscrit", nom: "Inscrit", role: "USER" },
];

const club = await prisma.club.findFirst({ where: { nom: CLUB } });
const equipe = club && await prisma.equipe.findFirst({ where: { clubId: club.id, nom: EQUIPE } });
if (!club || !equipe) {
  console.error(`Club « ${CLUB} » ou équipe « ${EQUIPE} » introuvable : lancez d'abord npm run db:seed.`);
  await prisma.$disconnect();
  process.exit(1);
}

const adminPassword = process.env.DEMO_ADMIN_PASSWORD;
let refereeId: number | null = null;

for (const account of ACCOUNTS) {
  const password = account.role === "ADMIN" ? adminPassword : DEMO_PASSWORD;
  if (!password) {
    console.log(`${account.pseudo} ignoré : définissez DEMO_ADMIN_PASSWORD pour le créer.`);
    continue;
  }

  const data = {
    nom: account.nom,
    prenom: "Démo",
    email: `${account.pseudo}@basketinspace.galaxy`,
    planete: "Lune",
    district: "Mer de la Tranquillité",
    telephone: null,
    anneeNaissance: null,
    motDePasse: hashPassword(password),
    role: account.role,
    clubId: account.club ? club.id : null,
    equipeId: account.joueur ? equipe.id : null,
    proprietaire: account.proprietaire ?? false,
    poste: account.joueur ? POSTE : null,
  };
  const user = await prisma.user.upsert({ where: { pseudo: account.pseudo }, create: { pseudo: account.pseudo, ...data }, update: data });

  await prisma.coach.deleteMany({ where: { userId: user.id } });
  if (account.coach) await prisma.coach.create({ data: { userId: user.id, equipeId: equipe.id } });
  if (account.role === "ARBITRE") refereeId = user.id;
  console.log(`${account.pseudo} prêt.`);
}

// L'arbitre de démonstration reçoit les matchs de démonstration qui n'ont pas encore d'arbitre
// (ceux du seed, créés sans passer par l'API qui en tire un au sort).
if (refereeId !== null) {
  const { count } = await prisma.evenement.updateMany({
    where: { type: "MATCH", arbitreId: null, equipeHoteId: { not: null } },
    data: { arbitreId: refereeId },
  });
  console.log(`${count} match(s) confié(s) à demo-arbitre.`);
}

await prisma.$disconnect();

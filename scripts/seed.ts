// Remplit la base avec les clubs, équipes, lieux, événements et articles de démonstration (#14, #85).
// Usage : npm run db:seed (base Turso : avec TURSO_DATABASE_URL et TURSO_AUTH_TOKEN, voir le README)
// N'ajoute que ce qui manque et ne modifie ni ne supprime rien : un club, une équipe, un lieu ou un
// article est reconnu à son nom, un événement à son titre et à son jour. Les dates sont comptées
// depuis aujourd'hui : relancé un autre jour, le script ajoute une nouvelle série d'événements à venir.
import { prisma } from "../server/prisma.js";

// equipes : deux par club (#33), avec des noms propres à chaque club pour qu'un match se lise
// « Apogée vs Queue de feu » et pas « Équipe A vs Équipe A ». La première joue les matchs.
const CLUBS = [
  { nom: "BasketInSpace", planete: "Lune", district: "Mer de la Tranquillité", description: "Le club fondateur de la fédération.", equipes: ["Apogée", "Périgée"] },
  { nom: "Comètes de Mars", planete: "Mars", district: "Olympus Mons", description: "Les spécialistes du tir longue distance.", equipes: ["Queue de feu", "Poussière rouge"] },
  { nom: "Nébuleuses d'Orion", planete: "Orion Prime", district: "Ceinture Est", description: "Un jeu de passes en orbite.", equipes: ["Nova", "Ceinture"] },
  { nom: "Satellites de Titan", planete: "Titan", district: "Lac Kraken", description: "La meilleure défense du système.", equipes: ["Kraken", "Brume de méthane"] },
];

const LIEUX = [
  { nom: "Dôme Lunaire", planete: "Lune", district: "Mer de la Tranquillité" },
  { nom: "Arène Orbitale", planete: "Lune", district: "Cratère Tycho" },
  { nom: "Base Olympus", planete: "Mars", district: "Olympus Mons" },
  { nom: "Station Nébula", planete: "Orion Prime", district: "Ceinture Est" },
  { nom: "Hangar Kraken", planete: "Titan", district: "Lac Kraken" },
];

// jour : nombre de jours après aujourd'hui. Deux clubs pour un match (leur première équipe), un pour
// un entraînement (equipe : indice dans les equipes du club, absent pour une séance de tout le club).
// score : [domicile, visiteur] d'un match passé, absent s'il reste à saisir.
const EVENEMENTS = [
  { jour: -12, heure: 20, minutes: 120, titre: "Satellites de Titan vs Comètes de Mars", lieu: 4, clubs: [3, 1], capacite: 160, score: [58, 71] },
  { jour: -6, heure: 20, minutes: 120, titre: "Nébuleuses d'Orion vs BasketInSpace", lieu: 3, clubs: [2, 0], capacite: 150, score: [64, 66] },
  { jour: -2, heure: 19, minutes: 120, titre: "Comètes de Mars vs Nébuleuses d'Orion", lieu: 2, clubs: [1, 2], capacite: 180 },
  { jour: -4, heure: 18, minutes: 90, titre: "Entraînement en apesanteur", lieu: 0, clubs: [0], capacite: 12 },
  { jour: 1, heure: 17, minutes: 60, titre: "Séance découverte", lieu: 1, clubs: [0], capacite: 10, description: "Pour les nouveaux joueurs : prise en main des rebonds en faible gravité." },
  { jour: 2, heure: 18, minutes: 90, titre: "Tirs en gravité réduite", lieu: 2, clubs: [1], equipe: 0, capacite: 14 },
  { jour: 3, heure: 20, minutes: 120, titre: "BasketInSpace vs Comètes de Mars", lieu: 1, clubs: [0, 1], capacite: 200 },
  { jour: 6, heure: 18, minutes: 90, titre: "Entraînement en apesanteur", lieu: 0, clubs: [0], capacite: 12 },
  { jour: 7, heure: 19, minutes: 90, titre: "Passes en orbite", lieu: 3, clubs: [2], equipe: 0, capacite: 12 },
  { jour: 8, heure: 18, minutes: 90, titre: "Entraînement de défense", lieu: 4, clubs: [3], equipe: 1, capacite: 2, description: "Séance en petit groupe." },
  { jour: 10, heure: 19, minutes: 120, titre: "Nébuleuses d'Orion vs Satellites de Titan", lieu: 3, clubs: [2, 3], capacite: 150 },
  { jour: 13, heure: 18, minutes: 90, titre: "Entraînement en apesanteur", lieu: 0, clubs: [0], capacite: 12 },
  { jour: 17, heure: 20, minutes: 120, titre: "BasketInSpace vs Nébuleuses d'Orion", lieu: 1, clubs: [0, 2], capacite: 200 },
  { jour: 24, heure: 15, minutes: 120, titre: "Comètes de Mars vs Satellites de Titan", lieu: 2, clubs: [1, 3], capacite: 180 },
  { jour: 31, heure: 20, minutes: 120, titre: "Satellites de Titan vs BasketInSpace", lieu: 4, clubs: [3, 0], capacite: 160 },
];

// Articles de démonstration, sans photo (la boutique affiche alors sa marque). rayon : nom de la catégorie.
const ARTICLES = [
  { rayon: "Ballons", nom: "Ballon lunaire", prix: 35, stock: 24, description: "Rebondit six fois plus haut en gravité lunaire." },
  { rayon: "Ballons", nom: "Ballon d'entraînement", prix: 20, stock: 40, description: "Lesté pour garder le contrôle en apesanteur." },
  { rayon: "Tenues", nom: "Maillot BasketInSpace", prix: 55, stock: 15, description: "Tissu respirant, compatible avec la combinaison." },
  { rayon: "Tenues", nom: "Chaussures magnétiques", prix: 120, stock: 3, description: "Pour rester au sol quand il le faut." },
  { rayon: "Protections", nom: "Casque de dunk", prix: 80, stock: 8, description: "Visière anti-reflets solaires." },
  { rayon: "Matériel sportif", nom: "Panier gonflable", prix: 150, stock: 0, description: "Se déploie en trente secondes sur n'importe quelle base." },
];

const clubIds: number[] = [];
/** Pour chaque club, les id de ses équipes, dans l'ordre de club.equipes. */
const equipeIds: number[][] = [];
for (const { equipes, ...club } of CLUBS) {
  const row = await prisma.club.findFirst({ where: { nom: club.nom } })
    ?? await prisma.club.create({ data: { ...club, logoUrl: "" } });
  clubIds.push(row.id);
  const ids: number[] = [];
  for (const nom of equipes) {
    const equipe = await prisma.equipe.upsert({ where: { clubId_nom: { clubId: row.id, nom } }, create: { nom, clubId: row.id }, update: {} });
    ids.push(equipe.id);
  }
  equipeIds.push(ids);
}

const lieuIds: number[] = [];
for (const lieu of LIEUX) {
  const row = await prisma.lieu.upsert({ where: { nom: lieu.nom }, create: lieu, update: {} });
  lieuIds.push(row.id);
}

let evenementsAjoutes = 0;
for (const { jour, heure, minutes, lieu, clubs, equipe, score, ...details } of EVENEMENTS) {
  const debut = new Date();
  debut.setDate(debut.getDate() + jour);
  debut.setHours(heure, 0, 0, 0);

  const jourDebut = new Date(debut);
  jourDebut.setHours(0, 0, 0, 0);
  const jourFin = new Date(jourDebut.getTime() + 24 * 3_600_000);
  const existe = await prisma.evenement.findFirst({ where: { titre: details.titre, debut: { gte: jourDebut, lt: jourFin } } });
  if (existe) continue;

  const match = clubs.length === 2;
  await prisma.evenement.create({
    data: {
      ...details,
      type: match ? "MATCH" : "ENTRAINEMENT",
      debut,
      fin: new Date(debut.getTime() + minutes * 60_000),
      lieuId: lieuIds[lieu],
      scoreHote: score?.[0],
      scoreInvite: score?.[1],
      clubHoteId: clubIds[clubs[0]],
      clubInviteId: match ? clubIds[clubs[1]] : null,
      equipeHoteId: match ? equipeIds[clubs[0]][0] : equipe === undefined ? null : equipeIds[clubs[0]][equipe],
      equipeInviteId: match ? equipeIds[clubs[1]][0] : null,
    },
  });
  evenementsAjoutes++;
}

let articlesAjoutes = 0;
for (const { rayon, ...article } of ARTICLES) {
  if (await prisma.article.findFirst({ where: { nom: article.nom } })) continue;
  const categorie = await prisma.categorie.upsert({ where: { nom: rayon }, create: { nom: rayon }, update: {} });
  await prisma.article.create({ data: { ...article, photoUrl: "", categorieId: categorie.id } });
  articlesAjoutes++;
}

console.log(`${CLUBS.length} clubs et ${LIEUX.length} lieux en place.`);
console.log(`${evenementsAjoutes} événement(s) et ${articlesAjoutes} article(s) ajoutés (ceux qui existaient déjà sont gardés).`);
await prisma.$disconnect();

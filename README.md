# BasketInSpace

Site de la fédération du BasketInSpace, un basket fictif joué en apesanteur, sur le modèle de la FFBB : clubs et équipes, calendrier des entraînements et des matchs, réservations, scores et boutique. Projet PGL 2026-2027, équipe 4 (Tanguy DECORDE, Edgar FLAUD, Cyrian GOMME, Oliver WEST).

Projet React + TypeScript + Vite, avec Bootstrap 5.3 et React Router. Une petite API Express + Prisma (dossier `server/`) gère les comptes. Pages réalisées :

| Page                    | URL                          | État                                                           |
| ----------------------- | ---------------------------- | -------------------------------------------------------------- |
| Accueil                 | `/`                          | Terminée                                                       |
| Calendrier              | `/calendrier`                | Reliée à la base ; les admins et les coachs y gèrent les événements |
| Réservations            | `/reservation`               | Matchs de mon équipe, mes inscriptions et réservations, entraînements et matchs ouverts |
| Clubs                   | `/clubs`, `/clubs/:id`       | Liste, équipes et coachs (gérés par les propriétaires du club et les admins), joueurs et postes (choisis par le coach), membres et rôles, prochains matchs, résultats |
| Scores                  | `/scores`                    | Résultats des matchs et leur arbitre ; l'arbitre du match ou un admin y saisit le score |
| Boutique                | `/boutique`                  | Catégories et recherche en place, aucun article pour l'instant |
| Mentions légales        | `/mentions-legales`          | Éditeur, contact, hébergeurs, données personnelles et cookie de session |
| Connexion / inscription | `/connexion`, `/inscription` | Reliées à la base via l'API                                    |

Les documents de chaque sprint (Product Backlog, Sprint Backlog, cahier de tests, compte rendu de rétrospective) sont dans [`docs/`](docs/).

## Comptes de démonstration

Sur le site en ligne ([basket.techieollie.com](https://basket.techieollie.com)), un compte par rôle permet de tout essayer sans s'inscrire. Le mot de passe est le même pour tous : **`demo-basket-2026`**. Connectez-vous avec le pseudo.

| Pseudo         | Rôle                                         | Ce qu'il permet d'essayer                                                                 |
| -------------- | -------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `demo-arbitre` | Arbitre                                      | Les scores à saisir de ses matchs (page Scores) ; un arbitre n'appartient à aucun club    |
| `demo-proprio` | Propriétaire du club BasketInSpace           | Créer, renommer et supprimer les équipes du club, choisir leurs coachs                    |
| `demo-coach`   | Coach de l'équipe Apogée (BasketInSpace)     | Ajouter des membres du club à son équipe, leur donner un poste ; gérer ses événements     |
| `demo-joueur`  | Joueur d'Apogée, poste Meneur                | Les matchs de son équipe et les entraînements ouverts (page Réservations)                 |
| `demo-membre`  | Membre de BasketInSpace, sans équipe         | Réserver une place de spectateur, rejoindre une équipe via son coach                      |
| `demo-inscrit` | Compte sans club                             | Choisir un club, réserver, commander dans la boutique                                     |

Il existe aussi un compte `demo-admin`. Son mot de passe n'est pas publié, car le dépôt est public et un admin peut tout modifier : demandez-le à l'équipe.

Ces comptes sont partagés : n'importe qui peut les modifier. `npm run db:demo` les remet dans leur état de démonstration (voir [Déploiement](#déploiement-vercel), étape 7).

- [Comptes de démonstration](#comptes-de-démonstration)
- [Installation du projet](#installation-du-projet)
- [Base de données](#base-de-données)
- [API](#api)
- [Déploiement (Vercel)](#déploiement-vercel)
- [Structure du code](#structure-du-code)
- [Installer et configurer git et gh](#installer-et-configurer-git-et-gh)
  - [Windows](#windows)
- [Les bases de git](#les-bases-de-git)
- [Méthode de travail : issues, branches et pull requests](#méthode-de-travail--issues-branches-et-pull-requests)
- [Conventions de nommage](#conventions-de-nommage)

## Installation du projet

Sous Windows, suivez d'abord [l'installation des outils](#windows). Il vous faut :

- **git**
- **Node.js 22 LTS ou plus récent** (Vite demande au minimum 20.19 ou 22.12). Vérifiez avec `node -v`.
- **gh** (GitHub CLI). Facultatif mais recommandé, voir [plus bas](#installer-et-configurer-git-et-gh).

Une fois ces outils installés :

```sh
# 1. Cloner le dépôt (en SSH, voir « S'authentifier sur GitHub » plus bas)
git clone git@github.com:TechieOllie/BasketInSpace.git
# ou avec gh :
gh repo clone TechieOllie/BasketInSpace

# 2. Aller dans le dossier du projet
cd BasketInSpace

# 3. Installer les dépendances (versions exactes de package-lock.json)
npm ci

# 4. Créer la base de données locale (voir « Base de données » plus bas)
cp .env.example .env
npm run db:migrate
npm run db:seed   # clubs, lieux, événements et articles de démonstration

# 5. Lancer l'API (dans un premier terminal) : http://localhost:3001
npm run dev:api

# 6. Lancer le site (dans un second terminal), puis ouvrir l'URL affichée (en général http://localhost:5173)
npm run dev
```

Le site et l'API tournent dans deux terminaux séparés. Vite redirige les requêtes `/api/...` vers l'API (voir `vite.config.ts`) : sans `npm run dev:api`, les pages s'affichent mais la connexion et l'inscription échouent.

Autres scripts :

| Commande             | Ce qu'elle fait                                                                 |
| -------------------- | ------------------------------------------------------------------------------- |
| `npm run dev`        | Serveur de dev du site avec rechargement automatique                            |
| `npm run dev:api`    | Lance l'API sur le port 3001, relancée à chaque modification de `server/`       |
| `npm run build`      | Vérifie les types et construit le site de production dans `dist/`               |
| `npm run build:api`  | Compile l'API dans `dist-server/`                                               |
| `npm run start:api`  | Lance l'API compilée (après `build:api`)                                        |
| `npm run preview`    | Sert le dossier `dist/` construit, en local                                     |
| `npm run lint`       | Lance ESLint                                                                    |
| `npm test`           | Lance les tests de l'API (Vitest) sur une base SQLite temporaire                |
| `npm run db:migrate` | Applique les migrations à la base locale (et en crée une si le schéma a changé) |
| `npm run db:reset`   | Vide la base locale et rejoue toutes les migrations                             |
| `npm run db:seed`    | Ajoute les clubs, lieux, événements et articles de démonstration (sans doublon) |
| `npm run db:demo`    | Crée les [comptes de démonstration](#comptes-de-démonstration), ou les remet dans leur état de départ |
| `npm run db:studio`  | Ouvre Prisma Studio sur la base locale pour voir et modifier les données        |
| `npm run user:role -- <pseudo> [ADMIN\|USER]` | Donne (ou retire) le rôle administrateur à un compte          |
| `npm run db:phones [-- --apply]`  | Remet les téléphones enregistrés au bon format, vide les invalides (sans `--apply` : liste seulement) |

Les polices (Unbounded, Manrope) sont chargées depuis Google Fonts : il faut une connexion internet.

> Utilisez `npm ci` après un clone ou un pull. N'utilisez `npm install <paquet>` que pour ajouter une dépendance, et commitez alors `package.json` **et** `package-lock.json` ensemble.

## Base de données

La base est gérée avec [Prisma 7](https://www.prisma.io/docs) et SQLite : pas de serveur à installer, la base est un simple fichier `prisma/dev.db`. Le schéma est dans `prisma/schema.prisma` (11 tables : `User`, `Club`, `Equipe`, `Poste`, `Lieu`, `Evenement`, `Reservation`, `Categorie`, `Article`, `Commande`, `LigneCommande`).

Initialiser la base après un clone :

```sh
cp .env.example .env      # sous Windows (PowerShell) : Copy-Item .env.example .env
npm run db:migrate
```

`.env` et `dev.db` restent sur votre machine (ils sont dans `.gitignore`). Le client Prisma est généré dans `src/generated/prisma/` à chaque `npm ci` ; il n'est pas commité non plus.

Modifier le schéma :

1. Éditez `prisma/schema.prisma`.
2. Lancez `npx prisma migrate dev --name <ce-qui-change>` (par exemple `--name ajout-stock-min`). Prisma crée un dossier dans `prisma/migrations/` et met la base à jour.
3. Commitez le schéma **et** le nouveau dossier de migration ensemble. Ne modifiez jamais une migration déjà poussée.

Après un pull qui apporte de nouvelles migrations, relancez `npm run db:migrate`.

Pour voir et modifier les données, lancez `npm run db:studio` : Prisma Studio s'ouvre dans le navigateur (l'adresse est aussi affichée dans le terminal). Les options sont transmises à Studio, par exemple `npm run db:studio -- --port 5556`. Lancer directement `npx prisma studio` ne marche pas : Prisma Studio 7 refuse les URL SQLite de la forme `file:./prisma/dev.db`, et `scripts/studio.ts` lui passe donc le chemin absolu de la base.

Le client Prisma ne tourne que côté serveur (Node), jamais dans le navigateur. Il est créé une seule fois dans `server/prisma.ts` ; importez-le depuis là :

```ts
import { prisma } from "./prisma.js";

const users = await prisma.user.findMany();
```

## API

En local, l'API est une application [Express 5](https://expressjs.com) déclarée dans `server/app.ts` et lancée par `server/index.ts` : elle sert les fonctions Vercel du dossier `api/` telles quelles. Elle lit `DATABASE_URL` dans `.env` et écoute sur le port 3001 (modifiable avec la variable `PORT`).

| Route                     | Ce qu'elle fait                                                                                         |
| ------------------------- | ------------------------------------------------------------------------------------------------------- |
| `GET /api/health`         | Répond `{ "status": "ok" }` : sert à vérifier que l'API tourne                                          |
| `POST /api/auth/register` | Crée un compte et ouvre une session. Le mot de passe est haché (scrypt)                                |
| `POST /api/auth/login`    | Vérifie l'e-mail (ou le pseudo) et le mot de passe, puis ouvre une session                              |
| `GET /api/auth/me`        | Renvoie l'utilisateur associé au cookie de session, ou `{ "user": null }` sans session valide          |
| `POST /api/auth/logout`   | Efface le cookie de session                                                                             |
| `PATCH /api/account`      | Connecté : modifie les informations du compte (US-29)                                                   |
| `POST /api/account/password` | Connecté : change le mot de passe (`motDePasseActuel`, `nouveauMotDePasse`)                         |
| `DELETE /api/account`     | Connecté : supprime le compte après vérification du mot de passe (`motDePasse`)                         |
| `PATCH /api/account/club` | Connecté : rejoint un club (`{ "clubId": 1 }`) en quittant le précédent, ou le quitte (`null`)          |
| `PATCH /api/account/team` | Connecté : quitte son équipe (`{ "teamId": null }`) ; c'est le coach qui ajoute les joueurs         |
| `GET /api/account/positions` | Connecté : liste des postes                                                                             |
| `GET /api/admin/users`    | Admin : liste les comptes                                                                               |
| `PATCH /api/admin/users`  | Admin : change le rôle d'un compte : `USER`, `ARBITRE` ou `ADMIN` (`{ "id": 2, "role": "ARBITRE" }`). Un arbitre quitte son club ; un compte qui n'est plus arbitre n'arbitre plus ses matchs à venir |
| `GET /api/events`         | Public : événements (places restantes, `reserved` si connecté), clubs et lieux ; `?id=` pour un seul    |
| `GET /api/clubs`          | Public : liste des clubs, ou un club avec ses équipes, ses membres et ses matchs (`?id=1`)                           |
| `GET /api/scores`         | Public : matchs terminés dont le score est saisi, du plus récent au plus ancien                         |
| `POST /api/clubs/teams`   | Propriétaire du club ou admin : crée une équipe (`{ "clubId": 1, "name": "Équipe A" }`)                 |
| `PATCH /api/clubs/teams`  | Propriétaire du club ou admin : renomme une équipe (`{ "id": 3, "name": "Équipe B" }`)                  |
| `DELETE /api/clubs/teams` | Propriétaire du club ou admin : supprime une équipe, ses joueurs restent dans le club (`{ "id": 3 }`)   |
| `PUT /api/clubs/coaches`  | Propriétaire du club ou admin : remplace les coachs d'une équipe, choisis parmi les membres du club (`{ "teamId": 3, "userIds": [2, 5] }`) |
| `PATCH /api/clubs/owners` | Admin : nomme un membre propriétaire de son club, ou lui retire ce rôle (`{ "clubId": 1, "userId": 2, "owner": true }`) |
| `PATCH /api/clubs/players` | Coach de l'équipe ou admin : met un membre du club dans l'équipe (`{ "userId": 2, "teamId": 3 }`) ou l'en retire (`null`), ou lui donne un poste (`{ "userId": 2, "positionId": 1 }`) |
| `POST /api/reservations`  | Connecté : s'inscrit à un entraînement de son équipe ou de tout son club, ou réserve une place de spectateur pour un match qu'il ne joue pas (`{ "id": 3 }`) ; refusé si c'est complet |
| `DELETE /api/reservations` | Connecté : annule son inscription ou sa réservation (`{ "id": 3 }`)                                    |
| `POST /api/events`        | Admin, ou coach d'une des équipes : crée un événement, dans un lieu existant (`venueId`) ou nouveau (`newVenue`). `teamIds` suit l'ordre de `clubIds` : obligatoire pour un match, facultatif pour un entraînement créé par un admin (tout le club). Un match reçoit un arbitre tiré au sort parmi les arbitres libres à ce moment |
| `PATCH /api/events`       | Admin, ou coach d'une des équipes avant et après : modifie un événement (mêmes champs, plus `id`)       |
| `DELETE /api/events`      | Admin, ou coach d'une des équipes : supprime un événement et ses réservations (`{ "id": 3 }`)          |
| `POST /api/admin/positions` | Admin : ajoute un poste (`{ "name": "Meneur" }`)                                                         |
| `PATCH /api/admin/positions` | Admin : renomme un poste, aussi pour les membres qui l'ont (`{ "id": 3, "name": "Meneur" }`)             |
| `DELETE /api/admin/positions` | Admin : supprime un poste, les membres qui l'ont n'en ont plus (`{ "id": 3 }`)                          |
| `GET /api/scores/pending` | Arbitre ou admin : matchs terminés qui attendent leur score (ceux qu'il arbitre, ou tous pour un admin) |
| `PATCH /api/scores`       | Arbitre du match ou admin : enregistre le score d'un match terminé (`{ "id": 3, "score": [64, 66] }`), ou le retire (`null`) |
| `GET /api/shop`           | Public : catégories de la boutique et articles en vente                                                  |
| `GET /api/shop/orders`    | Connecté : mes commandes, de la plus récente à la plus ancienne, au prix payé                            |
| `POST /api/shop/orders`   | Connecté : commande (`{ "items": [{ "id": 3, "quantity": 2 }] }`) ; le stock baisse dans la même transaction, 409 si un article manque |
| `GET /api/admin/articles` | Admin : tous les articles (retirés de la vente compris) et les catégories                                |
| `POST /api/admin/articles` | Admin : ajoute un article (`name`, `categoryId`, `price`, `stock`, `photoUrl` et `description` facultatifs) |
| `PATCH /api/admin/articles` | Admin : modifie un article (mêmes champs et `id`), ou seulement `{ "id": 3, "onSale": false }` pour le retirer de la vente |
| `DELETE /api/admin/articles` | Admin : supprime un article jamais commandé (409 sinon : le retirer de la vente)                      |
| `POST`, `PATCH`, `DELETE /api/admin/categories` | Admin : ajoute, renomme ou supprime une catégorie vide (`{ "id": 3, "name": "Ballons" }`) |

La session est un jeton signé de sept jours dans un cookie `HttpOnly`, `SameSite=Lax` et, en production, `Secure`. JavaScript ne peut pas lire le jeton et il n'est pas stocké dans `localStorage` ni dans la base. La base conserve normalement le compte et son hash de mot de passe ; elle ne sert pas d'écran d'administration.

Configurez `AUTH_TOKEN_SECRET` avec une valeur aléatoire d'au moins 32 caractères dans `.env` en local et dans les variables Vercel en production. Générez-en une avec `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`. Ne committez jamais la vraie valeur.

Les routes ne sont écrites qu'une fois, dans `api/` : `server/app.ts` les reprend pour l'API locale et les tests. L'offre gratuite de Vercel limite `api/` à 12 fichiers : ajoutez si possible l'action à un fichier existant (`auth.ts`, `account.ts`, `admin.ts`, `shop.ts`...), qui répond à toutes les adresses `/api/auth/...` grâce à `server/dispatch.ts` et à `vercel.json`. Un nouveau fichier de `api/` doit aussi être ajouté à la liste de `server/app.ts`.

### Rôles (US-10)

Chaque compte a un rôle `USER` (par défaut) ou `ADMIN`. Le rôle n'est pas stocké dans le cookie : `server/guards.ts` le relit en base à chaque requête, donc un compte rétrogradé perd ses droits immédiatement. Protégez une route ainsi :

```ts
app.post("/api/admin/articles", async (request, response) => {
  const admin = await requireAdmin(request, response); // répond 401 ou 403 sinon
  if (!admin) return;
  // ...
});
```

Utilisez `requireUser` pour une route réservée aux comptes connectés. Côté React, `isAdmin(user)` (dans `src/shared/types.ts`) sert seulement à masquer les liens : la vraie vérification est celle de l'API.

Le premier administrateur se crée en ligne de commande, après s'être inscrit sur le site : `npm run user:role -- <pseudo>`. En production, lancez la même commande avec `TURSO_DATABASE_URL` et `TURSO_AUTH_TOKEN` définis. Il peut ensuite nommer les autres admins depuis la page `/admin`.

Après le déploiement de la validation du téléphone (#58), lancez `npm run db:phones` avec ces mêmes variables pour lister les anciens numéros mal formés, puis `npm run db:phones -- --apply` pour les remettre en forme (ou vider ceux qui sont invalides) : sinon, leurs comptes ne pourraient plus enregistrer « Mon compte » sans corriger le téléphone.

## Déploiement (Vercel)

Le site est hébergé sur [Vercel](https://vercel.com), relié au dépôt GitHub :

- chaque push sur `main` met à jour le site de production ;
- chaque pull request reçoit sa propre **URL de prévisualisation**, postée en commentaire sur la PR. Pratique pour relire un changement sans le lancer en local.

La configuration est dans [`vercel.json`](vercel.json). Vercel lance `npm ci` puis `npm run build` et sert le dossier `dist/`. Toutes les URL renvoient vers `index.html` : une nouvelle page (comme `/calendrier`) fonctionne donc sans réglage supplémentaire.

L'API d'authentification est aussi publiée comme fonctions Vercel dans `api/`. La base partagée utilise [Turso](https://turso.tech), compatible SQLite/libSQL. Elle conserve les mêmes modèles que le schéma local ; le fichier `dev.db` n'est jamais utilisé en production.

Pour activer l'inscription sur le site déployé :

1. Créez une base Turso (`turso db create basketinspace`), récupérez son URL (`turso db show basketinspace --url`) et créez un token (`turso db tokens create basketinspace`).
2. Créez les tables dans cette nouvelle base en appliquant une seule fois chaque migration, dans l'ordre des dossiers de `prisma/migrations/`. Sous PowerShell, utilisez `Get-Content .\prisma\migrations\20261009114955_init\migration.sql -Raw | turso db shell basketinspace`, puis la même commande avec, dans l'ordre, `20261201210521_commande_anonymisee`, `20261203220000_lieux_et_details_evenement`, `20261209155717_donnees_perso_facultatives`, `20261220172148_equipes`, `20261220173506_postes`, `20261220175029_equipes_evenements`, `20261220204855_proprietaires_et_coachs`, `20261220230000_inscriptions_entrainements`, `20261220233000_arbitres`, puis `20261221120000_boutique`. Ces migrations créent les mêmes tables et relations que le schéma local ; elles ne copient pas les comptes de `dev.db`. Quand une nouvelle migration arrive, appliquez-la de la même façon à la base Turso existante.
3. Dans les paramètres Vercel du projet, ajoutez `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` et `AUTH_TOKEN_SECRET` aux environnements **Production**, **Preview** et **Development**. Ne mettez jamais ces valeurs dans Git.
4. Poussez les changements sur une branche et fusionnez la Pull Request. Vercel redéploiera le site avec les fonctions API.
5. Vérifiez `https://<votre-domaine>/api/health` : la réponse doit contenir `"database":"connected"`. Les utilisateurs créés ensuite seront visibles dans la base Turso, table `User`.
6. Facultatif : ajoutez les données de démonstration (clubs, équipes, événements, articles) avec `npm run db:seed`, lancé avec les variables Turso. Sous Linux ou macOS : `TURSO_DATABASE_URL="$(turso db show basketinspace --url)" TURSO_AUTH_TOKEN="$(turso db tokens create basketinspace --expiration 1d)" npm run db:seed`. Le script n'ajoute que ce qui manque et ne supprime rien. Relancé un autre jour, il ajoute une nouvelle série d'événements à venir : pratique quand le calendrier de démonstration est passé.
7. Facultatif : créez les [comptes de démonstration](#comptes-de-démonstration) avec `npm run db:demo`, lancé de la même façon, après le seed. Ajoutez `DEMO_ADMIN_PASSWORD="<mot de passe>"` pour créer aussi `demo-admin` ; sans cette variable, il est ignoré. Relancer la commande remet les comptes dans leur état de départ : mot de passe, rôle, club, équipe et poste.

En local, l'API continue d'utiliser `DATABASE_URL="file:./prisma/dev.db"` et `npm run db:migrate`. Turso n'est utilisé que si `TURSO_DATABASE_URL` est défini.

## Tests et intégration continue

`npm test` lance les tests de l'API avec [Vitest](https://vitest.dev). Ils démarrent l'application Express sur un port libre et l'appellent comme le ferait le site : rôles et droits, équipes et postes, adhésion à un club, événements, réservations, scores et boutique.

Les tests n'utilisent jamais `prisma/dev.db` ni Turso : `vitest.config.ts` crée une base SQLite dans le dossier temporaire du système, y applique toutes les migrations au lancement et la supprime à la fin. Les variables Turso sont vidées pour que `.env` ne puisse pas les remplacer.

Pour ajouter un test, créez un fichier `tests/<sujet>.test.ts` et utilisez les fonctions de `tests/helpers.ts` (`signUp`, `createClub`, `createTeam`, `createEvent`...). Chaque test crée ses propres données avec des noms uniques : ne comptez pas sur une base vide.

À chaque pull request (et sur `main` après une fusion), GitHub Actions lance `npm ci`, `npm run build` (qui vérifie aussi les types de l'API et des tests), `npm run lint` et `npm test` (voir `.github/workflows/ci.yml`). Une PR dont la vérification échoue ne doit pas être fusionnée.

## Structure du code

```
index.html              Polices Google Fonts, point d'entrée de Vite
prisma.config.ts        Configuration de Prisma (schéma, migrations, URL de la base)
prisma/
  schema.prisma         Modèles de la base de données
  migrations/           Migrations SQL versionnées
server/                 L'API (Node, jamais envoyée au navigateur)
  app.ts                Application Express : sert les fonctions de api/ (utilisée par index.ts et les tests)
  index.ts              Serveur Express local (npm run dev:api)
  auth.ts               Logique partagée d'inscription et de connexion
  account.ts            Modification, mot de passe et suppression du compte (US-29)
  admin.ts              Actions d'administration : rôles membre, arbitre et admin (US-10, #91)
  events.ts             Lecture et gestion des événements (US-15, US-17, US-33)
  coach.ts              Composition d'une équipe par son coach (US-32)
  clubs.ts              Clubs, équipes, membres publics et matchs (US-22 à US-25)
  clubAdmin.ts          Équipes, coachs et propriétaires d'un club (US-27, US-30, US-31)
  membership.ts         Rejoindre ou quitter un club, quitter son équipe (US-26)
  scores.ts             Résultats publics et saisie des scores par l'arbitre ou un admin (US-20, US-21, US-37)
  shop.ts               Boutique : catalogue, commandes, articles et catégories des admins (US-12 à US-14)
  positions.ts          Liste des postes et sa gestion par un admin (US-28)
  reservations.ts       Réserver une place de match, s'inscrire à un entraînement, annuler (US-18, US-19, US-34)
  dispatch.ts           Choisit l'action d'une fonction Vercel qui gère plusieurs adresses
  guards.ts             requireUser / requireAdmin : vérifient la session et le rôle
  respond.ts            Applique le cookie de session et envoie la réponse
  prisma.ts             Client Prisma partagé
api/                    Fonctions Vercel : toutes les routes, servies aussi en local par server/app.ts
scripts/set-role.ts     Donne ou retire le rôle admin (npm run user:role)
scripts/normalize-phones.ts  Remet les téléphones au format de #58 (npm run db:phones)
scripts/seed.ts         Données de démonstration (npm run db:seed)
scripts/demo-accounts.ts Comptes de démonstration, un par rôle (npm run db:demo)
scripts/studio.ts       Lance Prisma Studio sur la base SQLite locale (npm run db:studio)
tsconfig.server.json    Compilation de l'API dans dist-server/
tests/                  Tests Vitest de l'API (npm test)
  globalSetup.ts        Recrée la base de test temporaire et y applique les migrations
  helpers.ts            Lance l'API, comptes, clubs, équipes et événements de test
tsconfig.test.json      Vérification des types des tests
vitest.config.ts        Configuration de Vitest (base temporaire, jamais .env ni Turso)
.github/workflows/ci.yml  Vérifications lancées sur chaque pull request
src/
  generated/prisma/     Client Prisma généré (non commité)
  main.tsx              Importe les CSS (dans cet ordre), lit l'utilisateur connecté et déclare les routes
  ScrollManager.tsx     Remonte en haut de page (ou jusqu'à l'ancre #...) quand on change de page
  bootstrap/            Les pages, avec les classes Bootstrap 5.3
    HomePage.tsx        Accueil : assemble Navbar, Hero, Rules, Tiles, Footer
    Navbar.tsx  Hero.tsx  Rules.tsx  Tiles.tsx  Footer.tsx
    CalendarPage.tsx    Calendrier : MonthGrid, WeekGrid, EventList, EventChip, EventModal, EventFormModal (admin)
    ClubsPage.tsx ClubPage.tsx  Liste des clubs et page d'un club
    TeamsPanel.tsx      Équipes d'un club : les gérer (propriétaire, admin), quitter la sienne
    TeamRoster.tsx      Composition d'une équipe par son coach : joueurs et postes
    ScoresPage.tsx ScoreFormModal.tsx  Scores (/scores) et leur saisie (admin)
    ClubMembership.tsx  Rejoindre ou quitter un club
    PositionsPanel.tsx  Liste des postes (admin)
    ShopAdminPanel.tsx  Articles et catégories de la boutique (admin, US-14)
    ArticleFormModal.tsx  Ajouter ou modifier un article (admin)
    NameFormModal.tsx ConfirmModal.tsx  Modales communes : saisir un nom, confirmer une action
    ReservationPage.tsx Réservations (/reservation) : matchs de mon équipe, inscriptions, événements ouverts
    Modal.tsx           Cadre commun des modales
    ShopPage.tsx        Boutique : catalogue de l'API et panier gardé dans le navigateur (US-12, US-13)
    CartModal.tsx       Panier, commande et confirmation ; OrderLines sert aussi à « Mes commandes »
    LegalPage.tsx       Mentions légales (/mentions-legales)
    AuthPage.tsx        Connexion et inscription, appelle /api/auth/...
    AccountPage.tsx     Mon compte (/compte) : profil, mot de passe, suppression
    AdminPage.tsx       Administration (/admin) : rôles, postes et boutique, réservée aux admins
    FormField.tsx       Champ de formulaire partagé
    AccountMenu.tsx     Pastille du membre dans la navbar et son menu (Mon compte, Administration, déconnexion)
    MemberOrb.tsx       Pastille ballon-planète aux initiales : grise pour un membre, orange pour un admin
    bridge.css          Relie les variables de Bootstrap aux tokens et ajoute ce que Bootstrap n'a pas
  shared/
    tokens.css          Couleurs et polices
    base.css            Ciel étoilé, effets de verre, de relief et 3D, animations
    useTheme.ts         Mode clair/sombre (US-05), mémorisé dans le localStorage
    StarSky.tsx         Ciel étoilé qui suit le défilement
    HeroArt.tsx         Illustration du hero (ballon-planète)
    Icons.tsx           Icônes SVG
    content.ts          Liens, règles, tuiles, pied de page (et leurs types)
    events.ts           Types du calendrier, partagés avec l'API
    participation.ts    Ce qu'un compte peut faire pour un événement : s'inscrire, réserver, jouer (#89)
    clubs.ts            Types des clubs, partagés avec l'API
    shop.ts             Types de la boutique et panier (useCart), gardé dans le localStorage pour chaque compte
    useApi.ts           Lit une adresse de l'API
    useEvents.ts        Lit /api/events et convertit les dates en heure locale
    calendarUtils.ts    Calculs de dates du calendrier
    types.ts            Types partagés (`User`, `Role`) et `isAdmin`
    api.ts              callApi : appel JSON vers l'API avec message d'erreur
```

L'ordre des imports dans `main.tsx` compte : Bootstrap, puis `tokens.css`, `base.css` et `bridge.css`.

Le thème est porté par l'attribut `data-bs-theme` sur `<html>`, que Bootstrap lit nativement.

Les pages sont déclarées dans `main.tsx` avec React Router. Pour ajouter une page, ajoutez une `<Route>` et utilisez `<Link to="...">` (pas `<a href>`) pour y mener : la navigation se fait alors sans recharger la page. Toute URL inconnue affiche l'accueil.

Pour voir la navbar d'un utilisateur connecté (US-03), créez un compte sur `/inscription` puis connectez-vous. Sans utilisateur, les boutons « Réserver » mènent à `/connexion` (US-04).

À compléter : les textes entre crochets (description, règles, contacts, réseaux sociaux) dans `src/shared/content.ts` et dans `Hero.tsx` et `Rules.tsx`.

Le rendu n'a pas encore été vérifié dans un navigateur : l'aspect, le responsive et les animations restent à contrôler.

## Installer et configurer git et gh

### Installation

Choisissez les commandes de votre système :

#### Arch / Manjaro / CachyOS

```sh
sudo pacman -S git github-cli nodejs npm
```

#### Fedora

```sh
sudo dnf install git gh nodejs
```

#### Debian / Ubuntu

`gh` n'est pas dans les dépôts par défaut, il faut d'abord ajouter le dépôt de GitHub :

```sh
sudo apt update && sudo apt install -y git curl
sudo mkdir -p -m 755 /etc/apt/keyrings
curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg \
  | sudo tee /etc/apt/keyrings/githubcli-archive-keyring.gpg > /dev/null
sudo chmod go+r /etc/apt/keyrings/githubcli-archive-keyring.gpg
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" \
  | sudo tee /etc/apt/sources.list.d/github-cli.list > /dev/null
sudo apt update && sudo apt install -y gh
```

La version de Node.js fournie par Debian/Ubuntu est souvent trop ancienne. Installez-en une récente avec [nvm](https://github.com/nvm-sh/nvm) :

```sh
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash
# redémarrez le terminal, puis :
nvm install --lts
```

#### Windows

Utilisez **PowerShell** (pas l'invite de commandes). `winget` est fourni avec Windows 10 et 11 :

```powershell
winget install --id Git.Git -e
winget install --id GitHub.cli -e
winget install --id OpenJS.NodeJS.LTS -e
```

**Fermez puis rouvrez PowerShell** pour que les nouvelles commandes soient reconnues, puis vérifiez :

```powershell
git --version
gh --version
node -v
npm -v
```

Ensuite, les commandes de ce README s'utilisent telles quelles dans PowerShell ou dans Git Bash (installé avec git), à ces différences près :

- Si `npm` répond « l'exécution de scripts est désactivée sur ce système », autorisez les scripts pour votre utilisateur, puis réessayez :

  ```powershell
  Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
  ```

- Pour que git ne mélange pas les fins de ligne Windows (CRLF) et Linux (LF) :

  ```powershell
  git config --global core.autocrlf true
  ```

- Les commandes `sudo`, `apt`, `pacman`, `dnf` et `nvm` des autres sections ne s'appliquent pas à Windows.
- Clonez le projet dans un dossier simple, sans espaces ni accents dans le chemin (par exemple `C:\Projets`), et évitez les dossiers synchronisés par OneDrive.
- Si `npm run dev` est bloqué par le pare-feu Windows, autorisez l'accès aux réseaux privés.

Vérifiez que tout est installé :

```sh
git --version
gh --version
node -v
```

### Configurer git (une fois par ordinateur)

```sh
git config --global user.name "Prénom Nom"
git config --global user.email "vous@exemple.com"  # l'adresse de votre compte GitHub
git config --global init.defaultBranch main
git config --global pull.rebase true              # évite les commits de merge inutiles lors d'un pull
```

### S'authentifier sur GitHub

```sh
gh auth login
```

gh pose ses questions en anglais. Répondez :

1. **Where do you use GitHub?** → `GitHub.com`
2. **What is your preferred protocol for Git operations?** → `SSH`
3. **Upload your SSH public key?** → choisissez votre clé, ou laissez gh en générer une nouvelle
4. **How would you like to authenticate?** → `Login with a web browser`, puis collez le code affiché dans le terminal

Vérifiez que ça fonctionne :

```sh
gh auth status
ssh -T git@github.com   # doit afficher « Hi <pseudo>! You've successfully authenticated »
```

## Les bases de git

git enregistre l'historique des modifications des fichiers en local. GitHub héberge une copie partagée (le *remote*, appelé `origin`) sur laquelle tout le monde pousse (push) et récupère (pull) les changements.

| Commande                        | Ce qu'elle fait                                                   |
| ------------------------------- | ----------------------------------------------------------------- |
| `git status`                    | Affiche la branche courante et les fichiers modifiés              |
| `git diff`                      | Affiche les modifications pas encore indexées                     |
| `git add <fichier>` / `git add .` | Indexe les modifications pour le prochain commit                |
| `git commit -m "message"`       | Enregistre les modifications indexées dans un commit              |
| `git pull`                      | Récupère les derniers commits de GitHub pour la branche courante  |
| `git push`                      | Envoie vos commits sur GitHub                                     |
| `git switch <branche>`          | Passe sur une branche existante                                   |
| `git switch -c <branche>`       | Crée une nouvelle branche et passe dessus                         |
| `git branch`                    | Liste les branches locales                                        |
| `git log --oneline`             | Affiche l'historique des commits                                  |
| `git restore <fichier>`         | Annule les modifications non commitées d'un fichier (irréversible) |

**Règles :**

- **Ne jamais commiter directement sur `main`.** Tout le travail passe par une branche et une pull request.
- Faites `git pull` souvent pour ne pas trop vous éloigner du travail des autres.
- Faites des petits commits qui font chacun une seule chose.
- Ne commitez jamais `node_modules/`, `dist/`, les fichiers `.env` ni de mots de passe. Le `.gitignore` gère déjà les deux premiers.

### Messages de commit

Une phrase courte, en anglais, à l'impératif (comme pour compléter « This commit will… ») :

```
Add player score display
Fix ball bouncing through walls
Update README with setup steps
```

À éviter : `fixed stuff`, `wip`, `modifs`.

## Méthode de travail : issues, branches et pull requests

Chaque tâche suit les mêmes étapes :

### 1. Créer (ou choisir) une issue

Chaque tâche correspond à une issue sur GitHub. Créez-la sur le site, ou :

```sh
gh issue create --title "Add player score display" --body "Afficher le score actuel dans le coin supérieur."
gh issue list                  # voir les issues ouvertes
```

### 2. Créer une branche pour l'issue

Le plus simple est de laisser gh créer la branche et passer dessus ; il la nomme et la lie à l'issue automatiquement :

```sh
git switch main && git pull     # partir de la dernière version de main
gh issue develop 12 --checkout  # 12 = numéro de l'issue
```

Ou à la main (voir [nommage des branches](#branches)) :

```sh
git switch main && git pull
git switch -c 12-add-player-score-display
```

### 3. Travailler et commiter

```sh
git add .
git commit -m "Add score component"
# ... autant de fois que nécessaire
```

### 4. Pousser la branche

```sh
git push -u origin HEAD   # premier push d'une nouvelle branche
git push                  # les fois suivantes
```

### 5. Ouvrir une pull request

```sh
gh pr create --base main --fill
```

Ou sur le site avec le bouton **Compare & pull request**. Dans la description de la PR :

- expliquez **ce qui** a changé et **pourquoi**
- écrivez `Closes #12` pour que l'issue se ferme automatiquement au merge de la PR
- ajoutez des captures d'écran pour les changements visuels

### 6. Relecture et merge

- Une autre personne relit la PR. Elle peut la tester en local avec `gh pr checkout <numéro>`.
- Si des corrections sont demandées, commitez et poussez à nouveau sur la même branche ; la PR se met à jour toute seule.
- Avant de merger, vérifiez que `npm run build` et `npm run lint` passent.
- Mergez sur GitHub, ou avec `gh pr merge --squash --delete-branch`.

### 7. Nettoyer

```sh
git switch main
git pull
git branch -d 12-add-player-score-display
```

### Si `main` a changé pendant que vous travailliez

```sh
git switch main && git pull
git switch 12-add-player-score-display
git rebase main
# résolvez les conflits éventuels, puis : git add <fichier> && git rebase --continue
git push --force-with-lease
```

Ne faites un force-push que sur vos propres branches, jamais sur `main`.

## Conventions de nommage

### Branches

`<numéro-issue>-<description-courte>`, en anglais, tout en minuscules, mots séparés par des tirets :

```
1-init-react-project
12-add-player-score-display
15-fix-ball-collision
```

C'est le format que produisent `gh issue develop` et le bouton **Create a branch** de GitHub. Pas d'espaces, d'accents ni de majuscules.

### Fichiers et dossiers

| Quoi                              | Style                               | Exemple                              |
| --------------------------------- | ----------------------------------- | ------------------------------------ |
| Composants React                  | `PascalCase.tsx`                    | `ScoreBoard.tsx`                     |
| Styles d'un composant             | même nom que le composant           | `ScoreBoard.css`                     |
| Hooks                             | `useQuelqueChose.ts` (camelCase)    | `useGameLoop.ts`                     |
| Autre code TypeScript (utilitaires, logique) | `camelCase.ts`           | `collision.ts`, `mathUtils.ts`       |
| Types                             | `camelCase.ts` dans `src/types/`    | `src/types/player.ts`                |
| Ressources (images, sons…)        | `kebab-case`                        | `space-background.png`, `bounce.mp3` |
| Dossiers                          | `camelCase` ou minuscules           | `src/components/`, `src/hooks/`      |

Aussi :

- Un composant par fichier, et le nom du fichier correspond au nom du composant (`ScoreBoard.tsx` exporte `ScoreBoard`).
- Noms en anglais uniquement, sans espaces ni accents.
- Variables et fonctions en `camelCase`, composants et types en `PascalCase`, constantes en `UPPER_SNAKE_CASE`.

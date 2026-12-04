---
title: "BasketInSpace — Sprint Backlog, sprint 2"
subtitle: "PGL 2026-2027 · Équipe 4 · état au 04/12/2026"
---

# Le sprint

| | |
| --- | --- |
| **Dates** | 10/11/2026 → 04/12/2026 (soutenance 2) |
| **Équipe** | Tanguy DECORDE, Edgar FLAUD, Cyrian GOMME, Oliver WEST |
| **Scrum Master** | Edgar FLAUD |
| **Outils** | GitHub (issues, branches, pull requests, tableau de projet), Vercel (déploiement), Turso (base de données en ligne), Bruno (tests de l'API) |
| **Application déployée** | <https://basket.techieollie.com/> |

**Objectif du sprint :** s'attaquer au cœur du sujet, comme prévu à la fin du sprint 1 : les comptes (inscription, connexion, rôles), la gestion des équipes, la planification des événements et les réservations. La connexion passe en premier, car la plupart des autres user stories en dépendent.

**Bilan de l'objectif :** atteint en grande partie. Les comptes, la planification des événements, les réservations et les clubs fonctionnent de bout en bout sur le site déployé, avec une vraie base de données. Seules les équipes (US-25, US-27) n'ont pas été commencées : elles passent au sprint 3.

# User stories du sprint

Les tailles et les points suivent l'échelle du Product Backlog (XS = 1, S = 2, M = 3, L = 5, XL = 8).

| ID | User story | Taille | Pts | Issue / PR | Statut |
| ------ | ----------------------------------- | :----: | ---: | ------- | -------- |
| US-03 | Inscription et connexion depuis la navbar (fin, reportée du sprint 1) | XS | 1 | #5 / PR #52, #59 | Terminé |
| US-04 | Réserver depuis la navbar (fin, reportée du sprint 1) | XS | 1 | #14 / PR #63 | Terminé |
| US-08 | Créer un compte | L | 5 | #5, #58 / PR #52, #68 | Partiel |
| US-09 | Se connecter / se déconnecter | M | 3 | #5 / PR #52 | Terminé |
| US-10 | Rôles Admin et User | M | 3 | #50 / PR #59 | Terminé |
| US-16 | Filtrer le calendrier (filtre par équipe, reporté du sprint 1) | S | 2 | #33 | Partiel |
| US-17 | Gérer les événements (admin) | L | 5 | #54 / PR #63 | Terminé |
| US-18 | Réserver une séance ou un match | XL | 8 | #14 / PR #63 | Terminé |
| US-22 | Parcourir les clubs | M | 3 | #16 / PR #64 | Terminé |
| US-25 | Voir les équipes d'un club | S | 2 | #33 | À faire |
| US-27 | Gérer les équipes (admin) | M | 3 | #33 | À faire |
| | **Total engagé au départ** | | **36** | | |
| US-29 | Gérer mon compte (ajoutée pendant le sprint) | M | 3 | #53 / PR #59 | Terminé |
| US-19 | Voir et annuler mes réservations (prévue au sprint 3) | M | 3 | #14 / PR #63 | Terminé |
| US-24 | Voir les matchs d'un club (prévue au sprint 3) | S | 2 | #16 / PR #64 | Terminé |
| US-23 | Voir les membres d'un club (prévue au sprint 3) | M | 3 | #16 / PR #64 | Partiel |

**Vélocité du sprint 2 : 32 points** (10 US terminées), contre 19 au sprint 1. Sur les 36 points engagés au départ, 24 sont terminés.

- **US-08** remplit tous ses critères sauf la vérification du format du téléphone (#58). La correction est dans la PR #68, en attente de relecture : à sa fusion, la vélocité passe à 37 points.
- **US-29** n'était pas prévue : elle découle de l'issue #53 (page de paramètres du compte), rédigée puis réalisée pendant le sprint.
- **US-19, US-23 et US-24** étaient prévues au sprint 3. Elles ont été réalisées avec les réservations et les clubs, dont elles partagent le code. US-23 reste partielle : l'équipe de chaque membre attend les équipes (#33).
- **Reportées au sprint 3 :** US-16, US-25, US-27 (7 points), qui dépendent toutes des équipes (#33).

# Tâches

La colonne « Responsable » reprend les auteurs des commits et des pull requests (PR).

## Comptes : inscription, connexion, rôles, Mon compte (US-03, US-08, US-09, US-10, US-29)

| Tâche | Responsable | Issue / PR | Statut |
| ---------------------------------------- | -------------- | -------------- | ---------- |
| Pages `/connexion` et `/inscription` : formulaires, onglets, vérifications dans le navigateur | Cyrian | #5 / PR #46 | Terminé |
| Relier les formulaires à l'API pour l'inscription | Tanguy | #5 / PR #52 | Terminé |
| API d'inscription et de connexion : mots de passe chiffrés (scrypt), pseudo et e-mail uniques | Tanguy, Oliver | #5 / PR #52 | Terminé |
| Session conservée dans un cookie sécurisé | Cyrian | #5 / PR #52 | Terminé |
| Faire fonctionner l'API sur Vercel (fonctions `api/`) avec la base Turso | Oliver | PR #52 | Terminé |
| Collection Bruno pour tester l'API à la main | Oliver | PR #52 | Terminé |
| Rôles USER et ADMIN vérifiés côté serveur à chaque requête (401 sans session, 403 pour un non-admin) | Oliver | #50, #57 / PR #59 | Terminé |
| Page `/admin` : liste et recherche des membres, changement de rôle | Oliver | #50 / PR #59 | Terminé |
| Page `/compte` : modifier son profil, changer son mot de passe, supprimer son compte | Oliver | #53 / PR #59 | Terminé |
| Menu du compte dans la navbar (pseudo, Mon compte, Administration, Se déconnecter) | Oliver | #5, #53 / PR #59 | Terminé |
| Rédiger US-29 et préciser US-10 dans `USER_STORIES.md` | Oliver | #53 / PR #59 | Terminé |
| Vérifier le format du numéro de téléphone, côté serveur (message d'erreur clair) et dans le navigateur (attribut `pattern`), à l'inscription et dans Mon compte | Edgar | #58 / PR #68 | En revue |

## Calendrier, événements et réservations (US-04, US-17, US-18, US-19)

| Tâche | Responsable | Issue / PR | Statut |
| ---------------------------------------- | -------------- | -------------- | ---------- |
| Rédiger les critères de la gestion des événements | Oliver | #54 | Terminé |
| Lire les événements du calendrier depuis la base, à la place des données fictives | Oliver | #14 / PR #63 | Terminé |
| Ajouter au modèle les lieux et les détails d'un événement (titre, fin, description), avec une migration | Oliver | #14 / PR #63 | Terminé |
| Réserver une place depuis le détail d'un événement : places restantes, confirmation ; refus si complet, déjà commencé ou déjà réservé | Oliver | #14 / PR #63 | Terminé |
| Page `/reservation` : mes réservations à venir et passées, annulation ; le bouton de la navbar y mène | Oliver | #14 / PR #63 | Terminé |
| Créer, modifier et supprimer des événements depuis le calendrier (admin) ; choisir un lieu existant ou en ajouter un | Oliver | #54 / PR #63 | Terminé |
| Données de démonstration (4 clubs, 5 lieux, 12 événements) : `npm run db:seed`, et dans la base en ligne | Oliver | PR #63 | Terminé |
| Calendrier sur mobile : flèches et période sur une seule ligne | Edgar | #39 / PR #56 | Terminé |

## Clubs (US-22, US-23, US-24)

| Tâche | Responsable | Issue / PR | Statut |
| ---------------------------------------- | -------------- | -------------- | ---------- |
| Page `/clubs` : nom, logo (ou initiales), planète et district de chaque club | Oliver | #16 / PR #64 | Terminé |
| Page `/clubs/:id` : membres (pseudo et poste seulement), 5 prochains matchs et 5 derniers résultats | Oliver | #16 / PR #64 | Terminé |
| Équipes d'un club, rejoindre un club, gérer les équipes, choisir son poste | — | #33 | À faire (sprint 3) |
| Liens entre le calendrier et les pages des clubs | — | #66, #67 | À faire (sprint 3) |

## Navigation, boutique et qualité

| Tâche | Responsable | Issue / PR | Statut |
| ---------------------------------------- | -------------- | -------------- | ---------- |
| Navigation avec React Router, sans rechargement de la page | Cyrian | #28 / PR #49 | Terminé |
| Retour en haut de page à chaque changement de page (`ScrollManager`) | Cyrian | #28 / PR #49 | Terminé |
| Corriger la navbar : « Découvrir les règles » ne cache plus le titre de la section | Cyrian | #44 / PR #48 | Terminé |
| Page Boutique : catégories, recherche, rayon vide (sans articles) | Cyrian | #17 / PR #49 | Terminé |
| Harmoniser l'interface de la page Boutique avec les autres pages | — | #60 | À faire (sprint 3) |
| Optimiser les performances de la page d'accueil : ciel étoilé fixe, flou de la navbar allégé ; mesuré avec l'onglet Performance de Chrome | Edgar | #45 / PR #47 | Terminé |
| `npm run db:studio` fonctionne de nouveau avec SQLite | Oliver | #38 / PR #62 | Terminé |
| Mises à jour des dépendances (Dependabot) | Oliver | PR #24, #34, #35, #41, #51, #55, #61 | Terminé |
| Tests automatisés (Vitest) | — | — | Reporté au sprint 3 |

## Déploiement

| Tâche | Responsable | Issue / PR | Statut |
| ---------------------------------------- | -------------- | -------------- | ---------- |
| Site sur Vercel ; une URL de prévisualisation pour chaque PR ; adresse <https://basket.techieollie.com/> | Oliver | PR #43 | Terminé (06/11, juste avant le sprint) |
| API et base de données en ligne : `/api/health` répond `{"status":"ok","database":"connected"}`, et `/api/events` et `/api/clubs` renvoient les données de la base (vérifié le 04/12) | Oliver | PR #52, #59, #63, #64 | Terminé |
| Regrouper les fonctions de l'API (11 → 6 fichiers) pour rester sous la limite de 12 fonctions de l'offre gratuite de Vercel | Oliver | PR #65 | Terminé |

# Suivi des actions de la rétrospective du sprint 1

| # | Action prévue | Où on en est |
| -- | ----------------------------------- | ------------------------ |
| 1 | Estimer chaque US et écrire un objectif de sprint | Fait : les US ont une taille et des points, et l'objectif est écrit en haut de ce document |
| 4 | Commencer par la connexion et l'API serveur | Fait : commencé dès le 13/11, en ligne le 01/12 ; cela a débloqué les réservations, les événements et les clubs |
| 5 | Chaque PR relue par un autre membre que son auteur | En partie : les PR sont fusionnées par un autre membre que leur auteur, mais presque toutes les fusions passent encore par Oliver |
| 8 | Tests automatisés (Vitest) | Pas commencé, reporté au sprint 3. L'API est testée à la main avec Bruno, et les PR #63 à #65 avec Playwright |
| 9 | Déployer l'application | Fait : site, API et base de données en ligne sur <https://basket.techieollie.com/> |

**Point d'attention pour la rétrospective :** l'essentiel du travail de fin de sprint (PR #59, #63, #64, #65) a été fait par une seule personne, en quelques jours. La répartition de la charge (action 2 de la rétrospective du sprint 1) reste à améliorer.

# Répartition par membre

| Membre | Travail réalisé pendant le sprint 2 |
| -------------- | ------------------------------------------------ |
| **Tanguy DECORDE** | Liaison entre le formulaire d'inscription et l'API, correction des erreurs de connexion à la base (PR #52) |
| **Edgar FLAUD** | Scrum Master. Optimisation des performances de la page d'accueil (mesures avant et après), correction du calendrier sur mobile, validation du format du téléphone (PR #68), documents du sprint 2 |
| **Cyrian GOMME** | Pages de connexion et d'inscription, session dans un cookie sécurisé, navigation avec React Router et `ScrollManager`, page Boutique, correction de la navbar, rédaction des issues des rôles (#50, #57) |
| **Oliver WEST** | API en ligne (fonctions Vercel et base Turso), collection Bruno, rôles et page Administration, page Mon compte, calendrier relié à la base, réservations, gestion des événements, pages des clubs, correction de `db:studio`, rédaction des issues #53, #54, #58, #60, #66 et #67, relecture et fusion des pull requests |

---
title: "BasketInSpace — Product Backlog"
subtitle: "PGL 2026-2027 · Équipe 4 · état au 04/12/2026 (fin du sprint 2)"
---

**Équipe 4 :** Tanguy DECORDE, Edgar FLAUD (Scrum Master du sprint 2), Cyrian GOMME, Oliver WEST

**Sujet :** application web permettant à un club sportif de gérer ses équipes, de planifier les matchs et tournois auxquels il participe, et toute autre option aidant le club à fonctionner.

**Notre interprétation :** le site est celui de la fédération du *BasketInSpace*, un basket fictif joué en apesanteur, sur le modèle de la Fédération française de basketball (FFBB). Il réunit tous les clubs, leurs équipes et leurs membres, et publie le calendrier des entraînements et des matchs, les scores et une boutique d'équipement.

**Application déployée :** <https://basket.techieollie.com/>

**Rôles utilisateurs :**

- **Visiteur** : personne non connectée.
- **Utilisateur** : joueur ou membre inscrit.
- **Administrateur** : gestionnaire du site.

Le détail de chaque user story (formulation complète et critères d'acceptation) est dans `USER_STORIES.md`, à la racine du dépôt.

# Ce qui a changé depuis le sprint 1

- **Statuts mis à jour** d'après les issues et les pull requests (PR) GitHub au 04/12/2026.
- **Nouvelle user story US-29 « Gérer mon compte »** (issue #53) : modifier son profil, changer son mot de passe, supprimer son compte. Elle a été ajoutée et réalisée pendant le sprint 2.
- **Nouvelles issues :** #50 (rôles, détaille US-10), #54 (gestion des événements par l'admin, détaille US-17), #58 (validation du format du téléphone, dernier critère de US-08), #60 (harmoniser la page Boutique), #66 et #67 (liens entre le calendrier et les pages des clubs).
- **Le site déployé utilise une vraie base de données :** l'API est publiée sur Vercel et la base est hébergée chez Turso (compatible SQLite). Comptes, calendrier, réservations et clubs fonctionnent en ligne.
- **Le calendrier lit maintenant la base** : les données fictives de `src/shared/events.ts` sont remplacées (PR #63).
- **US-19, US-23 et US-24, prévues au sprint 3, ont été réalisées en avance** (en entier ou en partie) avec les réservations et les clubs.

# Estimation

Nous estimons en tailles de t-shirt, converties en points pour calculer la vélocité. Chaque taille a une user story de référence, à laquelle on compare les autres.

| Taille | Points | US de référence | Pourquoi cette référence |
| ------ | -----: | ----------------------- | ---------------------------------------- |
| XS | 1 | US-06 Pied de page | Un composant statique, sans logique ni données |
| S  | 2 | US-05 Mode clair/sombre | Un état, un bouton et une sauvegarde dans le navigateur |
| M  | 3 | US-07 Identité visuelle | Palette, polices et styles appliqués à tout le site, en clair et en sombre |
| L  | 5 | US-15 Voir les événements (calendrier) | Vues mois et semaine, détails d'un événement, affichage mobile |
| XL | 8 | US-18 Réserver une séance ou un match | Demande une API serveur, l'authentification, la base de données et les règles de capacité |

# Priorités

Méthode MoSCoW, guidée par le sujet (gestion des équipes et planification des matchs avant tout) :

- **M** (*Must*) : indispensable au sujet.
- **S** (*Should*) : important, mais l'application reste utilisable sans.
- **C** (*Could*) : bonus, si le temps le permet.

# Backlog

Statuts : **Terminé** · **Partiel** (une partie des critères est remplie) · **À faire**.

## Page d'accueil et navigation

| ID | User story | Rôle | Prio | Taille | Pts | Issue | Sprint | Statut |
| ------ | ------------------------------ | ---------- | :---: | :----: | ---: | ------- | :----: | -------- |
| US-01 | Découvrir le sport (titre et description) | Visiteur | M | XS | 1 | #3, #7 | 1 | Terminé |
| US-02 | Naviguer sur le site (navbar) | Visiteur | M | S | 2 | #3, #6 | 1 | Terminé |
| US-03 | Inscription et connexion depuis la navbar | Visiteur | M | XS | 1 | #3, #5 | 1 → 2 | Terminé |
| US-04 | Réserver depuis la navbar | Utilisateur | S | XS | 1 | #3, #14 | 1 → 2 | Terminé |
| US-05 | Mode clair/sombre | Utilisateur | S | S | 2 | #3, #6 | 1 | Terminé |
| US-06 | Pied de page (footer) | Visiteur | M | XS | 1 | #3, #8 | 1 | Terminé |
| US-07 | Identité visuelle spatiale | Visiteur | M | M | 3 | #9 | 1 | Terminé |

## Comptes et rôles

| ID | User story | Rôle | Prio | Taille | Pts | Issue | Sprint | Statut |
| ------ | ------------------------------ | ---------- | :---: | :----: | ---: | ------- | :----: | -------- |
| US-08 | Créer un compte | Visiteur | M | L | 5 | #5, #58 | 2 | Partiel¹ |
| US-09 | Se connecter / se déconnecter | Utilisateur | M | M | 3 | #5 | 2 | Terminé |
| US-10 | Rôles Admin et User | Administrateur | M | M | 3 | #50 | 2 | Terminé |
| US-29 | Gérer mon compte | Utilisateur | S | M² | 3 | #53 | 2 | Terminé |

¹ Tous les critères sont remplis (PR #52), sauf la vérification du format du numéro de téléphone (#58). La correction est prête dans la PR #68, en attente de relecture : US-08 sera terminée à sa fusion.

² Estimation faite après coup : US-29 a été rédigée pendant le sprint, au moment de sa réalisation.

## Données et boutique

| ID | User story | Rôle | Prio | Taille | Pts | Issue | Sprint | Statut |
| ------ | ------------------------------ | ---------- | :---: | :----: | ---: | ------- | :----: | -------- |
| US-11 | Base de données persistante (Prisma) | Équipe | M | L | 5 | #11 | 1 | Terminé |
| US-12 | Parcourir la boutique | Visiteur | C | M | 3 | #17, #60 | 3 | Partiel³ |
| US-13 | Acheter un article (panier, commande) | Utilisateur | C | XL | 8 | #17 | 3 | À faire |
| US-14 | Gérer la boutique | Administrateur | C | L | 5 | #17 | 3 | À faire |

³ La page `/boutique` est en place (PR #49) avec les catégories, la recherche et un message quand le rayon est vide. Elle ne contient aucun article, et son interface doit être alignée sur les autres pages (#60).

## Calendrier et réservations

| ID | User story | Rôle | Prio | Taille | Pts | Issue | Sprint | Statut |
| ------ | ------------------------------ | ---------- | :---: | :----: | ---: | ------- | :----: | -------- |
| US-15 | Voir les entraînements et matchs à venir | Visiteur | M | L | 5 | #10, #14 | 1 | Terminé⁴ |
| US-16 | Filtrer le calendrier | Utilisateur | S | S | 2 | #10, #33 | 1 → 3 | Partiel⁵ |
| US-17 | Gérer les événements | Administrateur | M | L | 5 | #54 | 2 | Terminé⁶ |
| US-18 | Réserver une séance ou un match | Utilisateur | M | XL | 8 | #14 | 2 | Terminé |
| US-19 | Voir et annuler mes réservations | Utilisateur | S | M | 3 | #14 | 3 → 2 | Terminé |

⁴ Depuis la PR #63, le calendrier lit les événements dans la base de données, et non plus dans un fichier de données fictives.

⁵ Les filtres par type d'événement et par club fonctionnent. Le filtre par équipe attend que les équipes existent (US-25 à US-27).

⁶ En attendant les équipes (#33), un match oppose deux clubs et un entraînement concerne un club.

## Scores, clubs et équipes

| ID | User story | Rôle | Prio | Taille | Pts | Issue | Sprint | Statut |
| ------ | ------------------------------ | ---------- | :---: | :----: | ---: | ------- | :----: | -------- |
| US-20 | Consulter les scores | Visiteur | S | M | 3 | #15 | 3 | À faire |
| US-21 | Saisir les scores | Administrateur | S | S | 2 | #15 | 3 | À faire |
| US-22 | Parcourir les clubs | Visiteur | M | M | 3 | #16 | 2 | Terminé |
| US-23 | Voir les membres d'un club | Visiteur | S | M | 3 | #16 | 3 → 2 | Partiel⁷ |
| US-24 | Voir les matchs d'un club | Visiteur | S | S | 2 | #16 | 3 → 2 | Terminé⁸ |
| US-25 | Voir les équipes d'un club | Visiteur | M | S | 2 | #33 | 2 → 3 | À faire |
| US-26 | Rejoindre un club et une équipe | Utilisateur | M | L | 5 | #33 | 3 | À faire |
| US-27 | Gérer les équipes | Administrateur | M | M | 3 | #33 | 2 → 3 | À faire |
| US-28 | Choisir mon poste | Utilisateur | S | S | 2 | #33 | 3 | À faire |

⁷ La page d'un club liste ses membres avec leur pseudo et leur poste, jamais leur e-mail ni leur téléphone (PR #64). Il manque l'équipe de chaque membre, car les équipes n'existent pas encore (#33). Comme on ne peut pas encore rejoindre un club (US-26), la liste est souvent vide.

⁸ La page d'un club affiche ses 5 prochains matchs et ses 5 derniers résultats. Les résultats resteront vides tant que les scores ne pourront pas être saisis (US-21). Les issues #66 et #67 ajouteront des liens entre ces matchs, le calendrier et les pages des clubs.

## Tâches techniques

Ces éléments ne sont pas des user stories : ils ne sont pas comptés dans la vélocité.

| Tâche | Issue / PR | Sprint | Statut |
| -------------------------------------------- | -------- | :----: | ------- |
| Initialiser le projet React + TypeScript + Vite | #1 | 1 | Terminé |
| README : installation (Linux, Windows), méthode de travail git | #12 | 1 | Terminé |
| Corriger l'affichage sur petits et grands écrans | #20, #29 | 1 | Terminé |
| Icône du site (logo ballon) | #21 | 1 | Terminé |
| Navigation avec React Router, retour en haut de page à chaque changement de page | #28 / PR #49 | 2 | Terminé |
| Déploiement du site sur Vercel (<https://basket.techieollie.com/>) | PR #43 | 2 | Terminé |
| API serveur (Express en local, fonctions Vercel en ligne), session dans un cookie sécurisé | PR #52 | 2 | Terminé |
| Base de données hébergée (Turso) pour le site déployé, avec des données de démonstration (4 clubs, 5 lieux, 12 événements) | PR #52, #59, #63 | 2 | Terminé |
| Regrouper les fonctions de l'API pour rester sous la limite de 12 fonctions de l'offre gratuite de Vercel | PR #65 | 2 | Terminé |
| Collection Bruno pour tester l'API à la main | PR #52 | 2 | Terminé |
| Optimiser les performances de la page d'accueil (défilement saccadé) | #45 / PR #47 | 2 | Terminé |
| Le bouton « Découvrir les règles » cache le titre sous la navbar | #44 / PR #48 | 2 | Terminé |
| Calendrier sur mobile : la flèche « mois suivant » passe à la ligne | #39 / PR #56 | 2 | Terminé |
| `npm run db:studio` ne fonctionne pas avec SQLite | #38 / PR #62 | 2 | Terminé |
| Harmoniser l'interface de la page Boutique | #60 | 3 | À faire |
| Lien vers la page d'un club depuis le détail d'un événement | #66 | 3 | À faire |
| Voir le détail d'un match depuis la page d'un club | #67 | 3 | À faire |
| Tests automatisés (Vitest) | — | 3 | À faire |

# Synthèse

| | US | Points |
| --- | --: | --: |
| Backlog total | 29 | 94 |
| Terminées au sprint 1 | 7 | 19 |
| Terminées au sprint 2 | 10 | 32 |
| Partielles | 4 | 13 |
| À faire | 8 | 30 |

**Vélocité du sprint 2 : 32 points** (10 US), contre 19 au sprint 1. US-08 (5 points) n'est pas comptée : la validation du téléphone est dans la PR #68, pas encore fusionnée. À sa fusion, la vélocité passe à 37 points.

**Pour le sprint 3 :** comptes, calendrier, réservations et clubs sont en place. Reste le cœur « gestion des équipes » : les équipes et les postes (US-25 à US-28, issue #33), qui terminent aussi le filtre par équipe (US-16) et les membres d'un club (US-23). Viennent ensuite les scores (US-20, US-21) et les liens entre calendrier et clubs (#66, #67). La boutique (US-12 à US-14, priorité *Could*) sera abandonnée en premier si le temps manque.

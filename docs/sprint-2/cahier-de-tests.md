---
title: "BasketInSpace — Cahier de tests, sprint 2"
subtitle: "PGL 2026-2027 · Équipe 4"
---

# Conditions de test

| | |
| --- | --- |
| **Version testée** | branche `main` du dépôt GitHub `TechieOllie/BasketInSpace`, état du 04/12/2026 (après la fusion des PR #52, #56, #59, #62, #63, #64 et #65) ; T-19 sur la branche de la PR #68 |
| **Installation** | voir le README, section « Installation du projet » ; clone neuf, Node.js 24, npm 11 |
| **URL** | site déployé <https://basket.techieollie.com/> ; en local `http://localhost:5173` (`npm run dev`) et l'API sur `http://localhost:3001` (`npm run dev:api`) |
| **Navigateurs** | Firefox et Chromium (moteur de Chrome) ; exécution du 04/12 : Microsoft Edge et Chromium (deux moteurs Chromium), pas Firefox |
| **Tailles d'écran** | ordinateur (1440 px), tablette (800 px), mobile (375 et 390 px) |
| **Exécuté par / le** | Edgar FLAUD (parcours membre : inscription, connexion, réservations, Mon compte), avec l'aide de Claude, assistant IA (tests en visiteur) / 04/12/2026 |

**À savoir avant de tester :**

- Pages disponibles au sprint 2 : **Accueil** (`/`), **Calendrier** (`/calendrier`), **Réservations** (`/reservation`), **Clubs** (`/clubs` et `/clubs/:id`), **Boutique** (`/boutique`), **Connexion** (`/connexion`), **Inscription** (`/inscription`), **Mon compte** (`/compte`) et **Administration** (`/admin`). La page Scores n'existe pas encore.
- Le calendrier lit la base de données. En local, charger les données de démonstration avec `npm run db:seed` (4 clubs, 5 lieux, 12 événements) ; elles sont déjà dans la base en ligne.
- Les tests de compte et de réservation se font sur le site déployé, avec un compte de test créé pour l'occasion et supprimé à la fin (section « Mon compte »). Remplacer `XX` par vos initiales pour ne pas gêner les autres testeurs.
- Les tests d'administration (rôles et gestion des événements) se font **en local** : il faut nommer un administrateur avec `npm run user:role -- <pseudo>`, ce qui demande un accès direct à la base. On ne crée pas d'événements de test sur le site en ligne.
- Les tests du sprint 1 (T-06 à T-38 de son cahier de tests) sont rejoués en non-régression (dernier test du cahier).

**Statut :** OK = résultat conforme · KO = non conforme (voir « Anomalies relevées ») · NT = non testé.

# Installation et qualité du code

| ID | US | Étapes | Résultat attendu | Statut |
| ----- | ------ | ------------------------------- | ---------------------------------- | :----: |
| T-01 | — | Cloner le dépôt, puis `npm ci`, `cp .env.example .env`, `npm run db:migrate`, `npm run dev`. | Les commandes se terminent sans erreur ; le terminal affiche l'URL `http://localhost:5173`. | NT |
| T-02 | — | `npm run build` | Le build se termine sans erreur de type et crée le dossier `dist/`. | NT |
| T-03 | — | `npm run lint` | ESLint ne signale aucune erreur. | NT |
| T-04 | US-11 | `npm run db:studio` (anomalie #38 du sprint 1). | Prisma Studio s'ouvre et liste les 8 tables. | NT |
| T-05 | — | `npm run dev:api`, puis ouvrir `http://localhost:3001/api/health`. | Le terminal annonce l'API sur le port 3001 ; la page renvoie `"status":"ok"`. | NT |

# Site déployé

| ID | US | Étapes | Résultat attendu | Statut |
| ----- | ------ | ------------------------------- | ---------------------------------- | :----: |
| T-06 | — | Ouvrir <https://basket.techieollie.com/>. | La page d'accueil s'affiche, en HTTPS (cadenas dans la barre d'adresse), avec l'icône ballon dans l'onglet. | OK |
| T-07 | — | Taper directement <https://basket.techieollie.com/calendrier> dans la barre d'adresse, puis recharger la page (F5). | La page Calendrier s'affiche dans les deux cas (pas d'erreur 404). | OK |
| T-08 | US-11 | Ouvrir <https://basket.techieollie.com/api/health>. | La page renvoie `{"status":"ok","database":"connected"}` : l'API et la base en ligne répondent. | OK |
| T-09 | — | Ouvrir une PR sur GitHub et lire ses commentaires. | Vercel a posté un lien de prévisualisation ; ce lien affiche le site avec les modifications de la PR. | NT |

# Navigation (React Router)

| ID | US | Étapes | Résultat attendu | Statut |
| ----- | ------ | ------------------------------- | ---------------------------------- | :----: |
| T-10 | US-02 | F12, onglet Réseau. Cliquer sur Calendrier, Boutique puis Accueil dans la navbar. | La page change sans rechargement complet : aucune nouvelle requête de type « document » n'apparaît. | OK |
| T-11 | US-02 | Sur `/boutique`, regarder la navbar. | Le lien « Boutique » est mis en évidence (lien actif), et lui seul. | OK |
| T-12 | US-02 | Descendre en bas de la page d'accueil, puis cliquer sur la tuile « Calendrier » de « Explorer la galaxie ». | La page Calendrier s'affiche depuis son haut, pas au niveau où l'on était. | OK |
| T-13 | US-01 | Cliquer sur « Découvrir les règles » (issue #44). | La page défile jusqu'à « Le principe » / « Les règles » ; le titre de la section est entièrement visible sous la navbar. | OK |
| T-14 | US-02 | Ouvrir `/scores` (page pas encore réalisée). | La page d'accueil s'affiche, sans page blanche ni erreur. | OK |

# Inscription (US-08)

| ID | US | Étapes | Résultat attendu | Statut |
| ----- | ------ | ------------------------------- | ---------------------------------- | :----: |
| T-15 | US-08 | Cliquer sur « Connexion / Inscription », puis sur l'onglet « Inscription ». | L'adresse devient `/inscription` ; champs Prénom, Nom, Pseudo, Adresse e-mail, Téléphone, Année de naissance, Planète / système, District, Mot de passe, Confirmer le mot de passe. | OK |
| T-16 | US-08 | Cliquer sur « Créer mon compte » sans rien remplir. | Le formulaire n'est pas envoyé ; le navigateur signale le premier champ obligatoire vide. | OK |
| T-17 | US-08 | Remplir tous les champs, avec successivement : l'e-mail `joueur.mars`, le pseudo `ab`, l'année 2030, un mot de passe de 6 caractères. | Dans chaque cas, le formulaire n'est pas envoyé et le navigateur signale le champ en erreur. | OK |
| T-18 | US-08 | Remplir tous les champs correctement, avec deux mots de passe différents. | Le message « Les deux mots de passe doivent être identiques. » s'affiche. | OK |
| T-19 | US-08 | Branche de la PR #68 (issue #58), en local. Remplir tous les champs avec le téléphone `abc`, puis avec `1234567890123456` (16 chiffres), puis avec `+33 6 12 34 56 78`. | `abc` : le navigateur bloque l'envoi et affiche l'aide « De 6 à 15 chiffres… ». 16 chiffres : le message « Le numéro de téléphone n'est pas valide… » s'affiche. `+33 6 12 34 56 78` : le compte est créé. Même règle dans Mon compte. | OK |
| T-20 | US-08 | S'inscrire avec : Léa, Orbit, pseudo `test_XX`, `test.XX@mars.space`, 0612345678, 2001, Mars, Olympus Mons, mot de passe `Apesanteur1` (deux fois). | Le compte est créé, l'utilisateur est connecté et arrive sur la page d'accueil. | OK |
| T-21 | US-08 | Se déconnecter, puis refaire T-20 avec le même pseudo ; puis avec le même e-mail et un autre pseudo. | Le message « Le pseudo ou l'adresse e-mail est déjà utilisé. » s'affiche dans les deux cas. | OK |

# Connexion, déconnexion et navbar (US-03, US-09)

| ID | US | Étapes | Résultat attendu | Statut |
| ----- | ------ | ------------------------------- | ---------------------------------- | :----: |
| T-22 | US-09 | Sur `/connexion`, se connecter avec `test.XX@mars.space` / `Apesanteur1`. | Redirection vers la page d'accueil, connecté. | OK |
| T-23 | US-03 | Après T-22, regarder la navbar. | Le lien « Connexion / Inscription » est remplacé par la pastille du membre, avec son pseudo ; un clic ouvre un menu avec « Mon compte » et « Se déconnecter ». Pas de lien « Administration ». | OK |
| T-24 | US-09 | Recharger la page, fermer l'onglet puis rouvrir le site. | L'utilisateur est toujours connecté (la session est conservée). | OK |
| T-25 | US-09 | Menu du compte → « Se déconnecter ». | Le lien « Connexion / Inscription » revient dans la navbar. | OK |
| T-26 | US-09 | Se connecter avec `test.XX@mars.space` / `MauvaisMdp1`. | Le message « E-mail, pseudo ou mot de passe incorrect. » s'affiche ; pas de redirection. | OK |
| T-27 | US-09 | Se connecter avec le pseudo `test_XX` au lieu de l'e-mail. | La connexion réussit comme en T-22 (le champ accepte « E-mail ou pseudo »). | OK |
| T-28 | US-09 | Connecté, ouvrir `/connexion` dans la barre d'adresse. | Redirection vers la page d'accueil : un membre connecté ne revoit pas le formulaire. | OK |

# Rôles et administration (US-10, en local)

Prérequis : en local, créer deux comptes `admin_XX` et `membre_XX`, puis `npm run user:role -- admin_XX`.

| ID | US | Étapes | Résultat attendu | Statut |
| ----- | ------ | ------------------------------- | ---------------------------------- | :----: |
| T-29 | US-10 | Connecté en `membre_XX`, ouvrir `/admin`. | La page d'administration n'est pas accessible ; le menu du compte ne propose pas « Administration ». | NT |
| T-30 | US-10 | Connecté en `admin_XX` : la pastille du membre est orange ; menu → « Administration ». | La page « Administration » liste les membres ; la recherche par pseudo, nom ou e-mail filtre la liste. | NT |
| T-31 | US-10 | Passer `membre_XX` en « Admin », se connecter avec ce compte, puis le repasser en « Membre » depuis `admin_XX`. | `membre_XX` voit « Administration » quand il est admin, et perd l'accès dès qu'il redevient membre, sans avoir à se reconnecter. | NT |
| T-32 | US-10 | En `admin_XX`, essayer de se repasser soi-même en « Membre ». | Refus : « Vous ne pouvez pas retirer vos propres droits d'administrateur. » | NT |

# Calendrier et réservations (US-04, US-15, US-18, US-19)

| ID | US | Étapes | Résultat attendu | Statut |
| ----- | ------ | ------------------------------- | ---------------------------------- | :----: |
| T-33 | US-15 | Ouvrir `/calendrier` et afficher décembre 2026. | Les événements de la base apparaissent (par exemple « Entraînement en apesanteur ») ; entraînements et matchs ont des couleurs différentes. | OK |
| T-34 | US-18 | Déconnecté, ouvrir un événement à venir qui a des places. | Le détail affiche date, heure, lieu, clubs et places restantes ; le bouton mène à la page de connexion. | OK |
| T-35 | US-18 | Connecté avec le compte de test, ouvrir un entraînement à venir et cliquer sur « Réserver cette séance ». | Le message « Réservation confirmée. À bientôt sur le terrain ! » s'affiche ; le nombre de places restantes baisse de 1. | OK |
| T-36 | US-18 | Rouvrir le même événement. | Le détail indique que la place est réservée et propose d'annuler ; impossible de réserver une deuxième fois. | OK |
| T-37 | US-18 | Ouvrir un événement complet (0 place restante). | « Complet » est affiché et la réservation est impossible. | NT |
| T-38 | US-18 | Ouvrir un événement déjà passé. | Pas de bouton de réservation : « Réservations closes » (ou « Vous aviez réservé »). | OK |
| T-39 | US-04 | Connecté, cliquer sur « Réserver une séance/match » dans la navbar. | La page `/reservation` s'affiche, avec l'événement réservé en T-35 dans les réservations à venir. | OK |
| T-40 | US-19 | Sur `/reservation`, ouvrir l'événement réservé et annuler la réservation, puis confirmer. | Le message « Réservation annulée. » s'affiche ; l'événement disparaît des réservations à venir et la place est rendue. | OK |

# Gestion des événements (US-17, en local, admin)

Prérequis : `npm run db:seed`, connecté avec `admin_XX` (voir « Rôles et administration »).

| ID | US | Étapes | Résultat attendu | Statut |
| ----- | ------ | ------------------------------- | ---------------------------------- | :----: |
| T-41 | US-17 | Connecté en `membre_XX`, ouvrir `/calendrier`. | Pas de bouton « Ajouter un événement » ; le détail d'un événement ne propose ni « Modifier » ni « Supprimer ». | NT |
| T-42 | US-17 | Connecté en `admin_XX`, cliquer sur « Ajouter un événement ». Choisir « Match » : deux équipes (domicile, visiteuse), début, fin, lieu existant, capacité 20. « Créer l'événement ». | Le match apparaît dans le calendrier, au bon jour, avec les deux clubs. | NT |
| T-43 | US-17 | Créer un entraînement en choisissant « + Ajouter un lieu » : nom, planète et district d'un nouveau lieu. | L'entraînement est créé avec une seule équipe ; le nouveau lieu est proposé dans la liste pour les événements suivants. | NT |
| T-44 | US-17 | Créer un match en choisissant deux fois le même club. | La création est refusée : un match oppose deux équipes différentes. | NT |
| T-45 | US-17 | Ouvrir le match créé en T-42 → « Modifier » ; changer l'heure de début et la capacité, enregistrer. | Le détail affiche la nouvelle heure et la nouvelle capacité. | NT |
| T-46 | US-17 | Réserver une place sur ce match avec `membre_XX`, puis, en `admin_XX`, baisser la capacité à 0. | Refus : « 1 place(s) déjà réservée(s) : la capacité ne peut pas être inférieure. » | NT |
| T-47 | US-17 | En `admin_XX`, « Supprimer » ce match et confirmer. | Une confirmation rappelle le nombre de réservations ; après confirmation, le match et ses réservations disparaissent. | NT |

# Clubs (US-22, US-23, US-24)

| ID | US | Étapes | Résultat attendu | Statut |
| ----- | ------ | ------------------------------- | ---------------------------------- | :----: |
| T-48 | US-22 | Cliquer sur « Clubs » dans la navbar. | La page `/clubs` liste les 4 clubs avec leur nom, leur logo (ou leurs initiales), leur planète et leur district. | OK |
| T-49 | US-22 | Cliquer sur « Voir le club » pour le club BasketInSpace. | La page du club s'affiche, avec un lien « ← Tous les clubs ». | OK |
| T-50 | US-24 | Sur cette page, lire « Prochains matchs » et « Derniers résultats ». | Les prochains matchs du club sont listés (jusqu'à 5) ; sans score saisi, « Aucun résultat pour le moment. » | OK |
| T-51 | US-23 | Lire la liste des membres. Puis F12 → Réseau, ouvrir la réponse de l'API du club. | Seuls le pseudo et le poste (ou « Sans poste ») sont affichés ; l'e-mail et le téléphone n'apparaissent ni sur la page ni dans la réponse de l'API. | OK |
| T-52 | US-22 | Ouvrir `/clubs/999` (club inexistant). | Un message d'erreur s'affiche, sans page blanche. | OK |

# Mon compte (US-29)

| ID | US | Étapes | Résultat attendu | Statut |
| ----- | ------ | ------------------------------- | ---------------------------------- | :----: |
| T-53 | US-29 | Déconnecté, ouvrir `/compte`. | La page n'est pas accessible : redirection vers la connexion ou vers l'accueil. | OK |
| T-54 | US-29 | Connecté, menu du compte → « Mon compte ». Changer le district, puis « Enregistrer les modifications ». | Le message « Modifications enregistrées. » s'affiche ; après rechargement, le nouveau district est conservé. | OK |
| T-55 | US-29 | Section « Mot de passe » : saisir un mauvais mot de passe actuel. | Le message « Le mot de passe actuel est incorrect. » s'affiche. | OK |
| T-56 | US-29 | Changer le mot de passe pour `Apesanteur2`, se déconnecter, se reconnecter avec `Apesanteur2`. | Le message « Mot de passe changé. » s'affiche ; la connexion fonctionne avec le nouveau mot de passe, plus avec l'ancien. | OK |
| T-57 | US-29 | Section « Supprimer le compte » : confirmer avec le mot de passe, puis « Supprimer définitivement ». Se reconnecter avec ce compte. | L'utilisateur est déconnecté ; la reconnexion échoue (« E-mail, pseudo ou mot de passe incorrect. »). | OK |

# Boutique

| ID | US | Étapes | Résultat attendu | Statut |
| ----- | ------ | ------------------------------- | ---------------------------------- | :----: |
| T-58 | US-12 | Ouvrir `/boutique`. | Titre « La boutique », compteur « 0 article », catégories (Tout le catalogue, Ballons, Tenues, Protections, Matériel sportif) et un message indiquant que les rayons sont vides. | OK |
| T-59 | US-12 | Cliquer sur « Matériel sportif », puis taper `ballon` dans la recherche. | La catégorie est mise en évidence ; un message adapté indique qu'aucun article ne correspond. | OK |

# Calendrier, affichage mobile et performances

| ID | US | Étapes | Résultat attendu | Statut |
| ----- | ------ | ------------------------------- | ---------------------------------- | :----: |
| T-60 | US-15 | En largeur 375 px puis 390 px, ouvrir `/calendrier`, en vue Mois puis Semaine (issue #39). | Les flèches ‹ et › encadrent la période sur la même ligne ; seul le bouton « Aujourd'hui » passe à la ligne suivante. | OK |
| T-61 | US-02 | En largeur 375 px, parcourir `/inscription`, `/compte`, `/admin`, `/reservation`, `/clubs` et `/boutique`. | Aucune barre de défilement horizontale ; aucun texte, champ ni bouton ne dépasse de l'écran. | OK |
| T-62 | US-02 | En largeur 375 px, connecté, ouvrir le menu de la navbar. | Le menu mobile affiche la pastille du membre et ses liens ; tout est cliquable. | OK |
| T-63 | — | Sur la page d'accueil, F12 → Performance → enregistrer, faire défiler la page pendant 5 secondes, arrêter (issue #45). | La piste « Frames » est verte : presque aucune image perdue (hachures rouges) pendant le défilement. | NT |
| T-64 | US-05 | F12 → Rendering → `prefers-reduced-motion: reduce`, puis recharger. | Le ciel étoilé, le vaisseau et la comète ne bougent plus. | NT |
| T-65 | US-05 | Passer en mode clair et parcourir `/connexion`, `/compte`, `/admin`, `/reservation`, `/clubs` et le détail d'un événement. | Tous les textes et champs restent lisibles ; les panneaux suivent le thème. | OK |

# API (Bruno)

| ID | US | Étapes | Résultat attendu | Statut |
| ----- | ------ | ------------------------------- | ---------------------------------- | :----: |
| T-66 | — | Dans Bruno, ouvrir le dossier `bruno/` et lancer les requêtes health, register et login (environnement local). | health renvoie 200 ; register renvoie 201 (ou 409 si le compte existe déjà) ; login renvoie 200 avec l'utilisateur. | NT |

# Non-régression

| ID | US | Étapes | Résultat attendu | Statut |
| ----- | ------ | ------------------------------- | ---------------------------------- | :----: |
| T-67 | US-01 à US-07, US-15, US-16 | Rejouer les tests T-06 à T-38 du cahier de tests du sprint 1, sur le site déployé. | Tous les tests du sprint 1 qui étaient OK le restent. | NT |

# Bilan de l'exécution

| | Nombre |
| --- | --: |
| Tests exécutés (sur 67) | 45 |
| OK | 45 |
| KO | 0 |
| NT | 22 |

**Anomalies relevées :** aucune.

**Remarques sur l'exécution du 04/12 :**

- Les tests du parcours membre (T-18 à T-28, T-35, T-36, T-39, T-40, T-54 à T-57, T-61, T-62, T-65) ont été exécutés par Edgar sur le site déployé, avec un compte de test supprimé à la fin (T-57). Les tests en visiteur ont été exécutés avec l'aide de Claude. Restent non testés (NT) : l'installation, les tests en local (administration, gestion des événements, Bruno), les performances et la non-régression complète du sprint 1.
- **T-19** : exécuté en local par Edgar sur la branche de la PR #68, avant son envoi.
- **T-17** : l'e-mail, le pseudo de 2 caractères et l'année 2030 sont refusés ; la longueur minimale de 8 caractères du mot de passe a été vérifiée dans le code de la page (attribut `minLength`), sans saisir de mot de passe.
- **T-37** : non testé, car aucun événement des données de démonstration n'est complet.
- **T-51** : la réponse de l'API d'un club ne contient ni e-mail ni téléphone ; la liste des membres est vide (on ne peut pas encore rejoindre un club), donc l'affichage d'un membre n'a pas pu être vérifié.
- **T-53** : `/compte`, `/admin` et `/reservation` renvoient un visiteur vers la page de connexion.
- **T-60** : vérifié à 375 px (le cas le plus étroit), en vue Mois et Semaine.
- **T-61** et **T-65** : vérifiés en visiteur, puis connecté (`/compte`, `/reservation`).
- **T-58** : conforme. Le message « Aucun article n'est actuellement référencé dans cette catégorie. » s'affiche aussi pour « Tout le catalogue » : déjà noté dans l'issue #60.
- **Observation (hors cahier) :** dans Microsoft Edge, l'icône en forme d'œil qui permet d'afficher le mot de passe disparaît après un premier affichage. Ce n'est pas un défaut du site : cette icône est ajoutée par Edge, qui la masque volontairement dès qu'on quitte le champ, et Chrome ou Firefox ne l'affichent pas. Amélioration proposée pour le sprint 3 : un bouton « Afficher le mot de passe » propre au site, qui fonctionne dans tous les navigateurs.

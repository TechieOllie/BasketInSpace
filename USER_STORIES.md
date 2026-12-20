# User Stories – Space BasketBall

**Rôles :**

- **Visiteur** : personne non connectée
- **Utilisateur** : personne inscrite et connectée
- **Administrateur** : gestionnaire du site

Rôles dans les clubs et la fédération (#86) :

- **Propriétaire** : gère un club, ses équipes et leurs coachs
- **Coach** : compose une ou plusieurs équipes de son club et planifie leurs événements
- **Joueur** : membre d'une équipe
- **Arbitre** : neutre, saisit le score des matchs qu'il arbitre
- **Spectateur** : utilisateur qui réserve une place pour assister à un match

---

## Page d'accueil (#3, #6, #7, #8)

### US-01 – Découvrir le sport

En tant que **visiteur**, je veux voir un grand titre et une description du Space BasketBall sur la page d'accueil, afin de comprendre en quoi consiste ce sport.

**Critères d'acceptation :**

- Le titre est affiché en grand, en haut de la section principale.
- Une description présente les règles et le principe du sport.

### US-02 – Naviguer sur le site (Navbar)

En tant que **visiteur**, je veux une barre de navigation présente sur toutes les pages, afin d'accéder rapidement aux différentes sections du site.

**Critères d'acceptation :**

- La navbar contient des liens vers l'accueil, le calendrier, les clubs, les scores et la boutique.
- Elle reste la même sur toutes les pages.
- Elle s'adapte aux écrans de mobile.

### US-03 – Accéder à l'inscription et à la connexion depuis la navbar

En tant que **visiteur**, je veux un lien vers l'inscription et la connexion dans la navbar, afin de créer un compte ou me connecter depuis n'importe quelle page.

**Critères d'acceptation :**

- Une fois connecté, le lien est remplacé par mon pseudo et un bouton de déconnexion.

### US-04 – Réserver depuis la navbar

En tant qu'**utilisateur**, je veux un bouton « Réserver une séance/match » dans la navbar, afin d'accéder directement à la réservation.

**Critères d'acceptation :**

- Si je ne suis pas connecté, le bouton me redirige vers la page de connexion.

> Révisée (#90) : le bouton s'appelle « Réserver ou s'inscrire », pour les places de spectateur (US-36) et les inscriptions aux entraînements (US-34).

### US-05 – Mode clair/sombre

En tant qu'**utilisateur**, je veux basculer entre un mode clair et un mode sombre, afin d'avoir un affichage confortable pour mes yeux.

**Critères d'acceptation :**

- Un bouton dans la navbar permet de changer de mode.
- Mon choix est conservé quand je reviens sur le site.

### US-06 – Pied de page (Footer)

En tant que **visiteur**, je veux un footer avec les informations habituelles, afin de trouver les contacts, les mentions légales et les liens utiles.

**Critères d'acceptation :**

- Le footer contient les contacts, les mentions légales, les réseaux sociaux et le copyright.
- Il est présent sur toutes les pages.

---

## Thème du site (#9)

### US-07 – Identité visuelle spatiale

En tant que **visiteur**, je veux un site dont le thème évoque l'espace (couleurs, typographies, visuels), afin de retrouver l'univers du Space BasketBall.

**Critères d'acceptation :**

- Une palette de couleurs et des polices sont définies et appliquées sur tout le site.
- Le thème fonctionne en mode clair comme en mode sombre.

---

## Inscription et connexion (#5)

### US-08 – Créer un compte

En tant que **visiteur**, je veux créer un compte, afin de pouvoir réserver des séances, rejoindre un club et acheter en boutique.

**Critères d'acceptation :**

- Le formulaire demande : nom, prénom, pseudo, e-mail, numéro de téléphone, année de naissance, et Système/Planète + District.
- Le Système/Planète + District est choisi parmi les lieux existants ; s'il n'existe pas encore, il est créé à l'inscription.
- Tous les champs sont validés (format de l'e-mail et du téléphone, pseudo unique, année de naissance cohérente).
- Un message d'erreur clair s'affiche si un champ est invalide.

### US-09 – Se connecter / se déconnecter

En tant qu'**utilisateur**, je veux me connecter avec mes identifiants et me déconnecter, afin d'accéder à mon espace de manière sécurisée.

**Critères d'acceptation :**

- Un message d'erreur s'affiche si les identifiants sont incorrects.
- Ma session est conservée tant que je ne me déconnecte pas.

### US-10 – Rôles utilisateur

En tant qu'**administrateur**, je veux disposer de droits supplémentaires par rapport à un utilisateur classique, afin de gérer le contenu du site.

**Critères d'acceptation :**

- Il existe deux rôles : Admin et User. Un nouveau compte est User.
- L'admin a accès à toutes les pages et actions du site.
- Les pages et actions d'administration sont inaccessibles aux User, ce qui est vérifié côté serveur.
- Un admin peut donner ou retirer le rôle Admin à un autre compte, mais pas se le retirer à lui-même.

---

## Base de données et boutique d'équipement (#11, #17)

### US-11 – Stockage persistant des données

En tant qu'**équipe de développement**, nous voulons une base de données (Prisma) pour les utilisateurs et la boutique, afin que les comptes, les réservations, les articles et les commandes soient conservés.

**Critères d'acceptation :**

- Des modèles Prisma sont créés pour User (avec son rôle), Article et Commande.
- Les migrations sont versionnées.
- Le README explique comment initialiser la base.

### US-12 – Parcourir la boutique

En tant que **visiteur**, je veux consulter les équipements de Space BasketBall en vente, afin de trouver le matériel dont j'ai besoin.

**Critères d'acceptation :**

- Chaque article affiche son nom, une photo, sa description, son prix et sa disponibilité en stock.
- Les articles peuvent être filtrés par catégorie (ballons, tenues, protections, etc.).

### US-13 – Acheter un article

En tant qu'**utilisateur connecté**, je veux ajouter des articles à un panier et passer commande, afin d'acheter mon équipement.

**Critères d'acceptation :**

- Je peux ajouter ou retirer un article du panier et changer la quantité.
- Il est impossible de commander un article en rupture de stock.
- Une confirmation s'affiche une fois la commande passée.

### US-14 – Gérer la boutique (admin)

En tant qu'**administrateur**, je veux ajouter, modifier et supprimer des articles et gérer leur stock, afin que le catalogue reste à jour.

---

## Calendrier (#10)

### US-15 – Voir les événements à venir

En tant que **visiteur**, je veux voir les entraînements et matchs à venir sur un calendrier, afin de savoir ce qui se passe et quand.

**Critères d'acceptation :**

- Le calendrier propose une vue par mois et par semaine.
- Les entraînements et les matchs sont différenciés visuellement.
- Cliquer sur un événement affiche ses détails : date, heure, lieu (planète/district), équipes concernées et leurs clubs.

### US-16 – Filtrer le calendrier

En tant qu'**utilisateur**, je veux filtrer le calendrier par club, par équipe ou par type d'événement, afin de ne voir que ce qui m'intéresse.

### US-17 – Gérer les événements (admin)

En tant qu'**administrateur**, je veux créer, modifier et supprimer des entraînements et des matchs, afin de garder le calendrier à jour.

**Critères d'acceptation :**

- Un match oppose deux équipes de clubs différents ; un entraînement concerne tout un club ou une seule de ses équipes.
- Le lieu est choisi parmi les lieux existants ; je peux en ajouter un nouveau s'il n'existe pas encore.

---

## Réservations, scores et clubs (#14, #15, #16)

### US-18 – Réserver une séance ou un match (#14)

En tant qu'**utilisateur connecté**, je veux réserver une place à un entraînement ou à un match depuis le calendrier, afin de garantir ma participation.

**Critères d'acceptation :**

- Le nombre de places restantes est affiché.
- Une réservation est impossible si l'événement est complet.
- Une confirmation s'affiche après la réservation.

> Révisée (#86) : les entraînements sont réservés aux joueurs concernés (US-34), et les matchs ouverts aux spectateurs (US-36). Les réservations d'entraînement déjà faites sont supprimées.

### US-19 – Gérer mes réservations (#14)

En tant qu'**utilisateur**, je veux voir et annuler mes réservations, afin de m'organiser.

### US-20 – Consulter les scores (#15)

En tant que **visiteur**, je veux voir les scores des matchs passés, afin de suivre les résultats.

**Critères d'acceptation :**

- Pour chaque match : les deux équipes et leurs clubs, le score final, la date et le lieu.
- Les matchs sont triés du plus récent au plus ancien.

### US-21 – Saisir les scores (admin) (#15)

En tant qu'**administrateur**, je veux enregistrer le score d'un match terminé, afin que les résultats soient publiés.

> Révisée (#86) : l'arbitre du match saisit son score (US-37) ; les administrateurs gardent cette saisie, par exemple pour un match sans arbitre.

### US-22 – Parcourir les clubs (#16)

En tant que **visiteur**, je veux consulter la liste des clubs, afin de découvrir les équipes existantes.

**Critères d'acceptation :**

- Chaque club affiche son nom, son logo et sa planète/district.
- Une page de détail présente chaque club.

### US-23 – Voir les membres d'un club (#16)

En tant que **visiteur**, je veux voir les membres d'un club, afin de connaître ses joueurs et son encadrement (coachs, arbitres, etc.).

**Critères d'acceptation :**

- La liste comprend les joueurs des équipes et les membres sans équipe (coachs, arbitres, etc.).
- Pour chaque membre, seuls le pseudo, le poste et l'équipe éventuelle sont affichés publiquement.
- L'e-mail et le téléphone ne sont jamais visibles.

### US-24 – Voir les matchs d'un club (#16)

En tant que **visiteur**, je veux voir les prochains matchs et les derniers résultats des équipes d'un club sur sa page, afin de suivre ce club.

---

## Équipes et postes (#33)

### US-25 – Voir les équipes d'un club

En tant que **visiteur**, je veux voir les équipes d'un club sur sa page, afin de savoir comment ses joueurs sont répartis.

**Critères d'acceptation :**

- Chaque équipe affiche son nom et ses joueurs.
- Pour chaque joueur, seuls le pseudo et le poste sont affichés.

### US-26 – Rejoindre un club

En tant qu'**utilisateur connecté**, je veux rejoindre ou quitter un club, afin d'en devenir membre.

**Critères d'acceptation :**

- Je peux être membre d'un club sans faire partie d'une équipe.
- Je n'appartiens qu'à un seul club et à une seule équipe à la fois.
- C'est le coach qui m'ajoute à une équipe de mon club (US-32) ; je peux quitter mon équipe.

> Révisée (#86, #88) : un membre ne choisit plus lui-même son équipe.

### US-27 – Gérer les équipes (admin)

En tant qu'**administrateur**, je veux créer, modifier et supprimer les équipes d'un club, afin que la liste des équipes reste à jour.

**Critères d'acceptation :**

- Chaque équipe appartient à un seul club.
- Supprimer une équipe ne retire pas ses joueurs du club.

### US-28 – Liste des postes

En tant qu'**administrateur**, je veux définir la liste des postes de jeu, afin que les coachs les attribuent à leurs joueurs.

**Critères d'acceptation :**

- La liste ne contient que des postes de jeu : « Coach » et « Arbitre » sont des rôles (US-31, US-37).
- Le poste d'un joueur est affiché à côté de son pseudo ; c'est son coach qui le choisit (US-32).

> Révisée (#86, #87, #88) : un membre ne choisit plus lui-même son poste.

---

## Rôles dans les clubs (#86)

### US-30 – Nommer les propriétaires d'un club (#87)

En tant qu'**administrateur**, je veux désigner le ou les propriétaires d'un club, afin qu'ils gèrent leur club eux-mêmes.

**Critères d'acceptation :**

- Un club peut avoir plusieurs propriétaires, choisis parmi ses membres.
- Je peux retirer ce rôle.
- La page du club affiche ses propriétaires.

### US-31 – Gérer mon club (#87)

En tant que **propriétaire d'un club**, je veux créer, renommer et supprimer ses équipes, et nommer leurs coachs, afin d'organiser mon club.

**Critères d'acceptation :**

- Je ne peux gérer que mon club ; ce qui est vérifié côté serveur.
- Je nomme les coachs parmi les membres du club. Un coach peut entraîner plusieurs équipes, et jouer dans l'une d'elles.
- La page du club affiche les coachs de chaque équipe.

### US-32 – Composer mon équipe (#88)

En tant que **coach**, je veux ajouter et retirer les joueurs de mes équipes et leur donner un poste, afin de composer mes équipes.

**Critères d'acceptation :**

- J'ajoute à mes équipes des membres de mon club seulement.
- Le poste est choisi dans la liste des postes (US-28).
- Je ne peux rien changer aux autres équipes ; ce qui est vérifié côté serveur.

### US-33 – Planifier les entraînements et les matchs de mes équipes (#88)

En tant que **coach**, je veux créer, modifier et supprimer les entraînements et les matchs de mes équipes, afin d'organiser leur saison.

**Critères d'acceptation :**

- Un match oppose une de mes équipes à une équipe d'un autre club ; l'autre coach n'a pas à l'accepter.
- Je ne peux rien changer aux événements des autres équipes, ni saisir de score.

### US-34 – M'inscrire aux entraînements de mon équipe (#89)

En tant que **joueur**, je veux m'inscrire aux entraînements de mon équipe, afin que mon coach sache qui vient.

**Critères d'acceptation :**

- Je ne peux m'inscrire qu'aux entraînements de mon équipe, ou de tout mon club.
- Les joueurs inscrits comptent dans la capacité de l'entraînement : l'inscription est impossible s'il est complet.
- Si je quitte mon équipe ou mon club, mes inscriptions aux entraînements à venir sont annulées ; mes inscriptions passées sont conservées.
- Mon coach voit qui est inscrit.

### US-35 – Voir les matchs où je joue (#89)

En tant que **joueur**, je veux voir les prochains matchs de mon équipe, afin de savoir quand je joue.

**Critères d'acceptation :**

- Je joue les matchs de mon équipe sans réserver de place.

### US-36 – Assister à un match (#90)

En tant qu'**utilisateur connecté**, je veux réserver une place de spectateur pour un match, afin d'y assister.

**Critères d'acceptation :**

- Le nombre de places restantes est affiché ; une réservation est impossible si le match est complet.
- La capacité d'un match ne compte que les spectateurs, pas les joueurs des deux équipes.
- Les entraînements ne sont pas ouverts aux spectateurs.
- Un visiteur qui veut réserver est renvoyé vers la connexion.

### US-37 – Saisir le score des matchs que j'arbitre (#91)

En tant qu'**arbitre**, je veux enregistrer le score des matchs que j'ai arbitrés, afin que les résultats soient publiés.

**Critères d'acceptation :**

- Un administrateur donne et retire le rôle d'arbitre ; un arbitre est neutre et n'appartient à aucun club.
- À la création d'un match, son arbitre est tiré au sort parmi les arbitres qui n'arbitrent pas déjà un match au même moment. S'il n'y en a aucun, le match est créé sans arbitre, et un administrateur saisira son score.
- L'arbitre reste sur le match si ses équipes ou sa date changent.
- Je ne peux saisir que le score des matchs terminés que j'ai arbitrés ; ce qui est vérifié côté serveur.

---

## Compte utilisateur (#53)

### US-29 – Gérer mon compte

En tant qu'**utilisateur**, je veux consulter et modifier les informations de mon compte, afin qu'elles restent à jour.

**Critères d'acceptation :**

- La page « Mon compte » est accessible depuis mon pseudo dans la navbar, et uniquement une fois connecté.
- Je peux modifier mon nom, prénom, pseudo, e-mail, téléphone, année de naissance, Système/Planète et District, avec les mêmes règles de validation qu'à l'inscription (pseudo et e-mail uniques).
- Je peux changer mon mot de passe en saisissant l'ancien, puis le nouveau deux fois.
- Je peux supprimer mon compte après avoir confirmé avec mon mot de passe ; mes réservations sont supprimées avec lui, mes commandes sont conservées mais anonymisées, et je suis déconnecté.
- Le dernier administrateur ne peut pas supprimer son compte.

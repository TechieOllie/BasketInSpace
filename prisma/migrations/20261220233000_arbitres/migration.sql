-- Rôle d'arbitre (#91). Le rôle ARBITRE ne demande aucune modification : SQLite stocke le rôle en texte.
-- Un match reçoit son arbitre, tiré au sort à sa création ; les matchs existants n'en ont pas.
-- ADD COLUMN plutôt que la reconstruction de la table générée par Prisma : supprimer "Evenement"
-- supprimerait en cascade ses réservations.
ALTER TABLE "Evenement" ADD COLUMN "arbitreId" INTEGER REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE;

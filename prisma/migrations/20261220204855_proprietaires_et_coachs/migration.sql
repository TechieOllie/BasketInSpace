-- Propriétaires des clubs et coachs des équipes (US-30, US-31, #87).
-- Colonne ajoutée sans recréer la table "User" : un DROP TABLE pourrait supprimer les
-- réservations en cascade.

-- CreateTable
CREATE TABLE "Coach" (
    "equipeId" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,

    PRIMARY KEY ("equipeId", "userId"),
    CONSTRAINT "Coach_equipeId_fkey" FOREIGN KEY ("equipeId") REFERENCES "Equipe" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Coach_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- AlterTable
ALTER TABLE "User" ADD COLUMN "proprietaire" BOOLEAN NOT NULL DEFAULT false;

-- « Coach » et « Arbitre » deviennent des rôles (#86) : ils quittent la liste des postes,
-- et les membres qui les avaient n'ont plus de poste.
UPDATE "User" SET "poste" = NULL WHERE "poste" IN ('Coach', 'Arbitre');
DELETE FROM "Poste" WHERE "nom" IN ('Coach', 'Arbitre');

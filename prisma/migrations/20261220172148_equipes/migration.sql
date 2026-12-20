-- Équipes des clubs (US-25, US-27, #33).
-- La colonne est ajoutée à User sans recréer la table : un DROP TABLE "User" pourrait
-- supprimer les réservations en cascade si les clés étrangères restent actives.

-- CreateTable
CREATE TABLE "Equipe" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nom" TEXT NOT NULL,
    "clubId" INTEGER NOT NULL,
    CONSTRAINT "Equipe_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "Equipe_clubId_nom_key" ON "Equipe"("clubId", "nom");

-- AlterTable
ALTER TABLE "User" ADD COLUMN "equipeId" INTEGER REFERENCES "Equipe" ("id") ON DELETE SET NULL ON UPDATE CASCADE;

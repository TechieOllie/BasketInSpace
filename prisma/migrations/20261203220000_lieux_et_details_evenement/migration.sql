-- Lieux partagés (US-17) et détails des événements affichés dans le calendrier (US-18).
-- Les événements déjà enregistrés sont conservés : leur lieu est créé à partir de leur
-- planète et de leur district, et leur fin est fixée deux heures après leur début.

-- CreateTable
CREATE TABLE "Lieu" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nom" TEXT NOT NULL,
    "planete" TEXT NOT NULL,
    "district" TEXT NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "Lieu_nom_key" ON "Lieu"("nom");

INSERT INTO "Lieu" ("nom", "planete", "district")
SELECT DISTINCT "district" || ' (' || "planete" || ')', "planete", "district" FROM "Evenement";

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Evenement" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "type" TEXT NOT NULL,
    "titre" TEXT NOT NULL,
    "description" TEXT,
    "debut" DATETIME NOT NULL,
    "fin" DATETIME NOT NULL,
    "lieuId" INTEGER NOT NULL,
    "capacite" INTEGER NOT NULL,
    "clubHoteId" INTEGER NOT NULL,
    "clubInviteId" INTEGER,
    "scoreHote" INTEGER,
    "scoreInvite" INTEGER,
    CONSTRAINT "Evenement_lieuId_fkey" FOREIGN KEY ("lieuId") REFERENCES "Lieu" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Evenement_clubHoteId_fkey" FOREIGN KEY ("clubHoteId") REFERENCES "Club" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Evenement_clubInviteId_fkey" FOREIGN KEY ("clubInviteId") REFERENCES "Club" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Evenement" ("id", "type", "titre", "debut", "fin", "lieuId", "capacite", "clubHoteId", "clubInviteId", "scoreHote", "scoreInvite")
SELECT e."id", e."type",
    CASE e."type" WHEN 'MATCH' THEN 'Match' ELSE 'Entraînement' END,
    e."debut",
    strftime('%Y-%m-%dT%H:%M:%S.000+00:00', e."debut", '+2 hours'),
    l."id", e."capacite", e."clubHoteId", e."clubInviteId", e."scoreHote", e."scoreInvite"
FROM "Evenement" e
JOIN "Lieu" l ON l."planete" = e."planete" AND l."district" = e."district";
DROP TABLE "Evenement";
ALTER TABLE "new_Evenement" RENAME TO "Evenement";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

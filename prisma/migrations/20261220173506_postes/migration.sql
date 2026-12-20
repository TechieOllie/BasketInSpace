-- Postes proposés aux membres (US-28, #33).
-- CreateTable
CREATE TABLE "Poste" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nom" TEXT NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "Poste_nom_key" ON "Poste"("nom");

-- Liste de départ, modifiable ensuite par les admins sur la page /admin.
INSERT INTO "Poste" ("nom") VALUES
    ('Meneur'), ('Arrière'), ('Ailier'), ('Ailier fort'), ('Pivot'), ('Coach'), ('Arbitre');

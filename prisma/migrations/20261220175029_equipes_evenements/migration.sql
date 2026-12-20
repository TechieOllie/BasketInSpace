-- Équipes d'un match ou d'un entraînement (US-16, US-17, #33).
-- Colonnes ajoutées sans recréer la table : un DROP TABLE "Evenement" pourrait supprimer
-- les réservations en cascade. Les événements déjà enregistrés n'ont pas d'équipe.

-- AlterTable
ALTER TABLE "Evenement" ADD COLUMN "equipeHoteId" INTEGER REFERENCES "Equipe" ("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Evenement" ADD COLUMN "equipeInviteId" INTEGER REFERENCES "Equipe" ("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Boutique (#85). Écrite à la main : un ALTER TABLE garde les lignes de commande en place.

-- Un article déjà commandé n'est pas supprimé (les lignes de commande le référencent) mais retiré de la vente.
ALTER TABLE "Article" ADD COLUMN "enVente" BOOLEAN NOT NULL DEFAULT true;

-- Les quatre rayons, jusqu'ici écrits dans le code de la page Boutique.
INSERT OR IGNORE INTO "Categorie" ("nom") VALUES ('Ballons'), ('Tenues'), ('Protections'), ('Matériel sportif');

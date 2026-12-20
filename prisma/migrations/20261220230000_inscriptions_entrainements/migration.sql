-- Inscriptions des joueurs aux entraînements (#89) : les anciennes réservations d'entraînement,
-- ouvertes à tous, sont supprimées. Les joueurs de l'équipe (ou du club) s'inscrivent de nouveau.
-- Les réservations de matchs (places de spectateur) sont conservées. Le schéma ne change pas.
DELETE FROM "Reservation"
WHERE "evenementId" IN (SELECT "id" FROM "Evenement" WHERE "type" = 'ENTRAINEMENT');

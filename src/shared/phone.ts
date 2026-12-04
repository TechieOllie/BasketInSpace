// Format du numéro de téléphone dans les formulaires (US-08, US-29, #58).
// Le navigateur refuse tout de suite un numéro mal formé ; le serveur refait la
// vérification complète, nombre de chiffres compris (server/auth.ts, isValidPhone).
// Pas de \d ni de - non échappé : l'attribut pattern est lu avec le drapeau « v ».
export const PHONE_PATTERN = "\\+?[0-9][0-9 .\\-]{5,24}";

export const PHONE_HINT = "De 6 à 15 chiffres, avec éventuellement un + au début. Exemple : 06 12 34 56 78 ou +33 6 12 34 56 78.";

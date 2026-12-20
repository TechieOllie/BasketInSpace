// Pages chargées à la demande (TP5 Green IT), regroupées dans un seul fichier JS
// (+ une feuille CSS). L'accueil reste dans le bundle principal. Un fichier par page
// ajoutait jusqu'à 8 petites requêtes sur /calendrier ; un seul lot suffit, et la
// navigation entre ces pages ne télécharge ensuite plus rien.
export { default as CalendarPage } from "./CalendarPage";
export { default as AuthPage } from "./AuthPage";
export { default as ClubPage } from "./ClubPage";
export { default as ClubsPage } from "./ClubsPage";
export { default as ScoresPage } from "./ScoresPage";
export { default as ShopPage } from "./ShopPage";
export { default as AccountPage } from "./AccountPage";
export { default as AdminPage } from "./AdminPage";
export { default as ReservationPage } from "./ReservationPage";
export { default as LegalPage } from "./LegalPage";
export { default as NotFoundPage } from "./NotFoundPage";

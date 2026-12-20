// Adresse inconnue : on le dit, plutôt que d'afficher l'accueil sous une autre URL.
import { Link } from "react-router-dom";
import StarSky from "../shared/StarSky";
import type { User } from "../shared/types";
import Footer from "./Footer";
import Navbar from "./Navbar";

export default function NotFoundPage({ user = null, onLogout }: { user?: User | null; onLogout?: () => void }) {
  return (
    <div className="sb-page d-flex flex-column min-vh-100">
      <StarSky />
      <Navbar user={user} onLogout={onLogout} />
      <main className="container py-5 flex-grow-1">
        <h1 className="sb-display sb-title sb-title-3d mb-3">Hors orbite</h1>
        <p className="fs-5 text-body-secondary mb-4 sb-lead">
          Cette page n'existe pas, ou elle a changé d'adresse. Vérifiez le lien, ou repartez de l'accueil.
        </p>
        <Link className="btn btn-primary rounded-pill px-4 sb-raised" to="/">Revenir à l'accueil</Link>
      </main>
      <Footer />
    </div>
  );
}

// Liste des clubs (US-22, #16).
import { Link } from "react-router-dom";
import StarSky from "../shared/StarSky";
import type { ClubSummary } from "../shared/clubs";
import type { User } from "../shared/types";
import { useApi } from "../shared/useApi";
import ClubLogo from "./ClubLogo";
import Footer from "./Footer";
import Navbar from "./Navbar";
import "./ClubsPage.css";

export default function ClubsPage({ user = null, onLogout }: { user?: User | null; onLogout?: () => void }) {
  const { data, error } = useApi<{ clubs: ClubSummary[] }>("/api/clubs", "Impossible de charger les clubs. Rechargez la page.");

  return (
    <div className="sb-page d-flex flex-column min-vh-100">
      <StarSky />
      <Navbar user={user} onLogout={onLogout} />
      <main className="container py-5 sb-clubs-main">
        <header className="mb-4 mb-lg-5">
          <h1 className="sb-display sb-title sb-title-3d mb-3">Clubs</h1>
          <p className="fs-5 text-body-secondary m-0 sb-clubs-lead">
            Découvrez les clubs du système, leurs membres et leurs matchs.
          </p>
        </header>

        {error ? (
          <p className="sb-clubs-error" role="alert">{error}</p>
        ) : !data ? (
          <p className="text-body-secondary">Chargement des clubs...</p>
        ) : data.clubs.length === 0 ? (
          <p className="text-body-secondary">Aucun club pour le moment.</p>
        ) : (
          <ul className="row row-cols-1 row-cols-md-2 g-4 list-unstyled mb-0">
            {data.clubs.map((club) => (
              <li className="col" key={club.id}>
                <Link to={`/clubs/${club.id}`} className="sb-tile sb-lift sb-club-card d-flex align-items-center h-100 p-4">
                  <ClubLogo name={club.name} logoUrl={club.logoUrl} size={72} />
                  <span className="sb-club-card__text d-flex flex-column">
                    <span className="sb-display fw-bold text-body">{club.name}</span>
                    <span className="text-body-secondary">{club.planet}, district {club.district}</span>
                    <span className="fw-bold sb-accent-text mt-2">Voir le club</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
      <Footer />
    </div>
  );
}

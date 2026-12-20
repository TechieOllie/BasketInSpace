// Scores (#15) : résultats des matchs passés (US-20), et leur saisie par l'arbitre du match (US-37, #91)
// ou par les admins (US-21).
import { useCallback, useState } from "react";
import StarSky from "../shared/StarSky";
import { formatLongDate, toLocalDateTime } from "../shared/calendarUtils";
import type { ClubMatch } from "../shared/clubs";
import { isAdmin, isReferee, type User } from "../shared/types";
import { useApi } from "../shared/useApi";
import Footer from "./Footer";
import Navbar from "./Navbar";
import ScoreFormModal from "./ScoreFormModal";
import "./ScoresPage.css";

type Matches = { matches: ClubMatch[] };

export default function ScoresPage({ user = null, onLogout }: { user?: User | null; onLogout?: () => void }) {
  const admin = isAdmin(user);
  const referee = isReferee(user);
  // Le même contrôle que l'API : un admin corrige tous les scores, un arbitre ceux de ses matchs.
  const canEdit = (match: ClubMatch) => admin || (referee && match.referee?.id === user?.id);
  const results = useApi<Matches>("/api/scores", "Impossible de charger les scores. Rechargez la page.");
  const pending = useApi<Matches>(
    admin || referee ? "/api/scores/pending" : null,
    "Impossible de charger les matchs sans score. Rechargez la page.",
  );
  const [editing, setEditing] = useState<ClubMatch | null>(null);
  const close = useCallback(() => setEditing(null), []);

  // Un score saisi ou retiré fait passer le match d'une liste à l'autre.
  const onSaved = async () => {
    await Promise.all([results.reload(), pending.reload()]);
  };

  return (
    <div className="sb-page d-flex flex-column min-vh-100">
      <StarSky />
      <Navbar user={user} onLogout={onLogout} />
      <main className="container py-5 sb-scores-main">
        <header className="mb-4 mb-lg-5">
          <h1 className="sb-display sb-title sb-title-3d mb-3">Scores</h1>
          <p className="fs-5 text-body-secondary m-0">Les résultats des matchs, du plus récent au plus ancien.</p>
        </header>

        {(admin || referee) && (pending.error || pending.data?.matches.length) ? (
          <section className="sb-glass border sb-scores-panel mb-4" aria-labelledby="scores-a-saisir">
            <h2 id="scores-a-saisir" className="sb-display fs-5 mb-3">
              {admin ? "Scores à saisir" : "Scores de mes matchs à saisir"}{pending.data ? ` (${pending.data.matches.length})` : ""}
            </h2>
            {pending.data ? (
              <ScoreList matches={pending.data.matches} canEdit={() => true} onEdit={setEditing} />
            ) : (
              <p className="sb-scores-error m-0" role="alert">{pending.error}</p>
            )}
          </section>
        ) : null}

        <section className="sb-glass border sb-scores-panel" aria-labelledby="resultats">
          <h2 id="resultats" className="sb-display fs-5 mb-3">Résultats</h2>
          {results.error ? (
            <p className="sb-scores-error m-0" role="alert">{results.error}</p>
          ) : !results.data ? (
            <p className="text-body-secondary m-0">Chargement des scores...</p>
          ) : results.data.matches.length === 0 ? (
            <p className="text-body-secondary m-0">Aucun résultat pour le moment.</p>
          ) : (
            <ScoreList matches={results.data.matches} canEdit={canEdit} onEdit={setEditing} />
          )}
        </section>
      </main>
      <Footer />

      {editing ? <ScoreFormModal match={editing} onClose={close} onSaved={onSaved} /> : null}
    </div>
  );
}

function ScoreList({
  matches,
  canEdit,
  onEdit,
}: {
  matches: ClubMatch[];
  canEdit: (match: ClubMatch) => boolean;
  onEdit: (match: ClubMatch) => void;
}) {
  return (
    <ul className="sb-scores list-unstyled m-0">
      {matches.map((match) => {
        const day = toLocalDateTime(new Date(match.start)).slice(0, 10);
        const away = match.away ?? "Adversaire retiré";
        return (
          <li key={match.id}>
            <p className="sb-score__info small text-body-secondary m-0">
              {formatLongDate(day)} {day.slice(0, 4)} · {match.venue} ({match.planet})
              {match.referee ? ` · Arbitre : ${match.referee.pseudo}` : null}
            </p>
            <div className="sb-score">
              <Side club={match.home} team={match.homeTeam} won={match.score !== null && match.score[0] > match.score[1]} />
              {match.score ? (
                <p className="sb-display sb-score__points m-0">{match.score[0]} – {match.score[1]}</p>
              ) : (
                <p className="sb-score__points text-body-secondary m-0">vs</p>
              )}
              <Side club={away} team={match.awayTeam} won={match.score !== null && match.score[1] > match.score[0]} />
            </div>
            {canEdit(match) ? (
              <button
                type="button"
                className={`btn btn-sm rounded-pill px-3 sb-score__edit ${match.score ? "btn-outline-secondary" : "btn-primary"}`}
                aria-label={`${match.score ? "Modifier" : "Saisir"} le score de ${match.home} vs ${away}`}
                onClick={() => onEdit(match)}
              >
                {match.score ? "Modifier" : "Saisir le score"}
              </button>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

function Side({ club, team, won }: { club: string; team: string | null; won: boolean }) {
  return (
    <p className="sb-score__side m-0">
      <span className={won ? "fw-bold" : ""}>{club}</span>
      {won ? <span className="visually-hidden"> (vainqueur)</span> : null}
      {team ? <span className="d-block small text-body-secondary">{team}</span> : null}
    </p>
  );
}

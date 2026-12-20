// Page d'un club : équipes, membres, prochains matchs et derniers résultats (US-22 à US-25, #16, #33).
// Un utilisateur connecté peut rejoindre le club et une de ses équipes (US-26).
// Un match ouvre son détail, avec la réservation pour un match à venir (US-15, #67).
import { useCallback, useState, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import StarSky from "../shared/StarSky";
import { formatLongDate, formatTime, toLocalDateTime } from "../shared/calendarUtils";
import type { ClubDetail, ClubMatch } from "../shared/clubs";
import type { User } from "../shared/types";
import { useApi } from "../shared/useApi";
import { useEvents } from "../shared/useEvents";
import ClubLogo from "./ClubLogo";
import ClubMembership from "./ClubMembership";
import EventModal from "./EventModal";
import Footer from "./Footer";
import Modal from "./Modal";
import Navbar from "./Navbar";
import TeamsPanel from "./TeamsPanel";
import "./CalendarPage.css";
import "./ClubsPage.css";

export default function ClubPage({
  user = null,
  sessionChecked,
  onUserChange,
  onLogout,
}: {
  user?: User | null;
  /** false tant qu'on ne sait pas si le visiteur est connecté. */
  sessionChecked: boolean;
  onUserChange: (user: User) => void;
  onLogout?: () => void;
}) {
  const { id = "" } = useParams();
  const { data, error, reload } = useApi<{ club: ClubDetail }>(
    `/api/clubs?id=${encodeURIComponent(id)}`,
    "Impossible de charger le club. Rechargez la page.",
  );
  const club = data?.club;
  const [matchId, setMatchId] = useState<number | null>(null);
  // Après un changement de club ou d'équipe : le profil, puis la liste des membres.
  const onMembershipChange = async (updated: User) => {
    onUserChange(updated);
    await reload();
  };
  const closeMatch = useCallback(() => setMatchId(null), []);

  return (
    <div className="sb-page d-flex flex-column min-vh-100">
      <StarSky />
      <Navbar user={user} onLogout={onLogout} />
      <main className="container py-5 sb-clubs-main">
        <Link className="sb-club-back d-inline-block mb-4 fw-bold" to="/clubs">← Tous les clubs</Link>

        {error ? (
          <p className="sb-clubs-error" role="alert">{error}</p>
        ) : !club ? (
          <p className="text-body-secondary">Chargement du club...</p>
        ) : (
          <>
            <header className="sb-club-head d-flex mb-4 mb-lg-5">
              <ClubLogo name={club.name} logoUrl={club.logoUrl} size={104} />
              <div className="sb-club-head__text">
                <h1 className="sb-display sb-title sb-title-3d sb-club-title mb-2">{club.name}</h1>
                <p className="fs-5 text-body-secondary m-0">{club.planet}, district {club.district}</p>
                {club.description ? <p className="mt-2 mb-0">{club.description}</p> : null}
                {sessionChecked ? (
                  <div className="mt-3">
                    <ClubMembership key={club.id} club={club} user={user} onChanged={onMembershipChange} />
                  </div>
                ) : null}
              </div>
            </header>

            <div className="sb-club-layout">
              <div className="d-grid gap-4">
                <TeamsPanel key={club.id} club={club} user={user} onChanged={reload} onMembershipChange={onMembershipChange} />
                <Panel id="prochains-matchs" title="Prochains matchs">
                  <MatchList matches={club.upcoming} emptyText="Aucun match prévu pour le moment." onSelect={setMatchId} />
                </Panel>
                <Panel id="resultats" title="Derniers résultats">
                  <MatchList matches={club.results} emptyText="Aucun résultat pour le moment." onSelect={setMatchId} />
                </Panel>
              </div>

              <Panel id="membres" title={`Membres (${club.members.length})`}>
                {club.members.length === 0 ? (
                  <p className="text-body-secondary m-0">Ce club n'a pas encore de membres.</p>
                ) : (
                  <ul className="sb-club-rows list-unstyled m-0">
                    {club.members.map((member) => (
                      <li key={member.pseudo} className="sb-club-member d-flex align-items-center justify-content-between gap-3">
                        <span className="d-flex flex-column">
                          <span className="fw-bold">{member.pseudo}</span>
                          {member.team ? <span className="small text-body-secondary">{member.team}</span> : null}
                        </span>
                        <span className="text-body-secondary">{member.position ?? "Sans poste"}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>
            </div>
          </>
        )}
      </main>
      <Footer />

      {matchId !== null ? <MatchModal key={matchId} id={matchId} user={user} onClose={closeMatch} /> : null}
    </div>
  );
}

/** Détail d'un match : seul cet événement est demandé à l'API (?id=…). */
function MatchModal({ id, user, onClose }: { id: number; user: User | null; onClose: () => void }) {
  const { data, error, reload } = useEvents(`?id=${id}`);
  const event = data?.events[0];

  if (event) return <EventModal event={event} clubs={data.clubs} user={user} onClose={onClose} onChanged={reload} />;
  if (!data && !error) return null;

  return (
    <Modal labelledBy="match-error" onClose={onClose} header={null}>
      <div className="modal-body">
        <p id="match-error" className="sb-clubs-error m-0" role="alert">
          {error || "Ce match n'existe plus."}
        </p>
      </div>
    </Modal>
  );
}

function Panel({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className="sb-glass border sb-club-panel" aria-labelledby={id}>
      <h2 id={id} className="sb-display fs-5 mb-3">{title}</h2>
      {children}
    </section>
  );
}

function MatchList({
  matches,
  emptyText,
  onSelect,
}: {
  matches: ClubMatch[];
  emptyText: string;
  onSelect: (id: number) => void;
}) {
  if (matches.length === 0) return <p className="text-body-secondary m-0">{emptyText}</p>;

  return (
    <ul className="sb-club-rows list-unstyled m-0">
      {matches.map((match) => {
        const start = toLocalDateTime(new Date(match.start));
        return (
          <li key={match.id}>
            <button
              type="button"
              className="sb-club-match d-flex align-items-center justify-content-between gap-3"
              aria-haspopup="dialog"
              onClick={() => onSelect(match.id)}
            >
              <span className="sb-club-match__text d-flex flex-column">
                <span className="fw-bold">{match.home} vs {match.away ?? "adversaire retiré"}</span>
                {match.homeTeam && match.awayTeam ? (
                  <span className="small">{match.homeTeam} vs {match.awayTeam}</span>
                ) : null}
                <span className="small text-body-secondary">
                  {formatLongDate(start.slice(0, 10))} {start.slice(0, 4)}, {formatTime(start)} · {match.venue} ({match.planet})
                </span>
              </span>
              {match.score ? <span className="sb-display sb-club-score flex-shrink-0 fw-bold">{match.score[0]} – {match.score[1]}</span> : null}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

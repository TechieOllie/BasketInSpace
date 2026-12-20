// Administration (US-10, #50) : rôles des membres, liste des postes (US-28) et boutique (US-14).
// La page n'est affichée qu'aux admins, mais c'est l'API (requireAdmin) qui fait foi.
import { useEffect, useMemo, useState } from "react";
import { SearchIcon } from "../shared/Icons";
import StarSky from "../shared/StarSky";
import { callApi } from "../shared/api";
import type { Role, User } from "../shared/types";
import Footer from "./Footer";
import MemberOrb from "./MemberOrb";
import Navbar from "./Navbar";
import PositionsPanel from "./PositionsPanel";
import ShopAdminPanel from "./ShopAdminPanel";
import "./AccountPage.css";

const ROLE_OPTIONS: { value: Role; label: string }[] = [
  { value: "USER", label: "Membre" },
  { value: "ARBITRE", label: "Arbitre" },
  { value: "ADMIN", label: "Admin" },
];

type Notice = { kind: "success" | "error"; text: string } | null;

export default function AdminPage({ user, onLogout }: { user: User; onLogout?: () => void }) {
  const [users, setUsers] = useState<User[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState<Notice>(null);
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    let active = true;
    callApi<{ users: User[] }>("/api/admin/users", "GET").then((result) => {
      if (!active) return;
      if (result.ok) setUsers(result.data.users);
      else setLoadError(result.error ?? "Impossible de charger les membres. Rechargez la page.");
    });
    return () => {
      active = false;
    };
  }, []);

  const visibleUsers = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("fr");
    if (!users || !q) return users ?? [];
    return users.filter((u) =>
      `${u.pseudo} ${u.prenom} ${u.nom} ${u.email}`.toLocaleLowerCase("fr").includes(q),
    );
  }, [users, query]);

  const adminCount = users?.filter((u) => u.role === "ADMIN").length ?? 0;
  const refereeCount = users?.filter((u) => u.role === "ARBITRE").length ?? 0;

  async function changeRole(target: User, role: Role) {
    if (target.role === role) return;
    setPendingId(target.id);
    setNotice(null);
    const result = await callApi<{ user: User }>("/api/admin/users", "PATCH", { id: target.id, role });
    setPendingId(null);

    if (result.ok) {
      setUsers((list) => list?.map((u) => (u.id === target.id ? result.data.user : u)) ?? null);
      setNotice({
        kind: "success",
        text: role === "ADMIN"
          ? `${target.pseudo} est maintenant admin.`
          : role === "ARBITRE"
            ? `${target.pseudo} est maintenant arbitre, sans club, et peut être tiré au sort pour les prochains matchs.`
            : `${target.pseudo} est maintenant membre${target.role === "ARBITRE" ? " ; ses matchs à venir n'ont plus d'arbitre" : ""}.`,
      });
    } else {
      setNotice({ kind: "error", text: result.error ?? "Impossible de changer le rôle. Réessayez." });
    }
  }

  return (
    <div className="sb-page d-flex flex-column min-vh-100">
      <StarSky />
      <Navbar user={user} onLogout={onLogout} />
      <main className="container py-5">
        <header className="mb-4 mb-lg-5">
          <h1 className="sb-display sb-title sb-title-3d sb-title--long mb-3">Administration</h1>
          <p className="fs-5 text-body-secondary m-0 sb-lead">
            Choisissez qui peut gérer le site, qui arbitre les matchs, quels postes sont proposés et ce que vend la boutique. Un arbitre
            n'appartient à aucun club : il est tiré au sort à la création de chaque match et en saisit le score. Les admins gèrent aussi les événements
            depuis le calendrier, les équipes depuis la page de chaque club et les scores depuis la
            page Scores.
          </p>
        </header>

        <section className="sb-glass border sb-account-panel sb-admin-panel" aria-labelledby="admin-members">
          <div className="sb-admin-toolbar d-flex flex-wrap align-items-center justify-content-between row-gap-3 column-gap-4">
            <div className="d-flex align-items-baseline gap-3 flex-wrap">
              <h2 id="admin-members" className="sb-display sb-account-section__title m-0">Membres</h2>
              {users ? (
                <p className="sb-count m-0">
                  <span className="sb-count__number">{users.length}</span> {users.length > 1 ? "inscrits" : "inscrit"}, dont{" "}
                  <span className="sb-count__number">{adminCount}</span> {adminCount > 1 ? "admins" : "admin"} et{" "}
                  <span className="sb-count__number">{refereeCount}</span> {refereeCount > 1 ? "arbitres" : "arbitre"}
                </p>
              ) : null}
            </div>
            <label className="sb-search d-flex align-items-center gap-2">
              <SearchIcon />
              <span className="visually-hidden">Rechercher un membre</span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Pseudo, nom ou e-mail"
              />
            </label>
          </div>

          <p
            className={`sb-account-result sb-admin-notice ${notice ? `sb-account-result--${notice.kind}` : ""}`}
            role="status"
            aria-live="polite"
          >
            {notice?.text}
          </p>

          {loadError ? (
            <p className="sb-account-result sb-account-result--error">{loadError}</p>
          ) : users === null ? (
            <p className="text-body-secondary mb-0">Chargement des membres...</p>
          ) : visibleUsers.length === 0 ? (
            <p className="text-body-secondary mb-0">Aucun membre ne correspond à « {query.trim()} ».</p>
          ) : (
            <ul className="sb-admin-list list-unstyled m-0">
              {visibleUsers.map((member) => {
                const self = member.id === user.id;
                const pending = pendingId === member.id;
                return (
                  <li key={member.id} className="sb-admin-row">
                    <MemberOrb user={member} size={44} />
                    <div className="sb-admin-row__who">
                      <p className="m-0 fw-bold">
                        {member.pseudo}
                        {self ? <span className="sb-admin-you">vous</span> : null}
                      </p>
                      <p className="m-0 text-body-secondary small">{member.prenom} {member.nom}</p>
                    </div>
                    <p className="sb-admin-row__email m-0 text-body-secondary small">{member.email}</p>
                    <div
                      className="sb-segmented d-inline-flex border sb-admin-role"
                      role="group"
                      aria-label={`Rôle de ${member.pseudo}`}
                      title={self ? "Vous ne pouvez pas retirer vos propres droits d'admin." : undefined}
                    >
                      {ROLE_OPTIONS.map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          className={`sb-pill ${member.role === option.value ? "active" : ""}`}
                          aria-pressed={member.role === option.value}
                          disabled={self || pending}
                          onClick={() => changeRole(member, option.value)}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <PositionsPanel />
        <ShopAdminPanel />
      </main>
      <Footer />
    </div>
  );
}

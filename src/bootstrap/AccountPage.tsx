// Mon compte (US-29, #53) : carte du joueur, profil, club et poste (US-28), mot de passe, suppression.
// Même gabarit que les pages Calendrier et Boutique : titre en relief, puis panneaux en verre.
import { useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import StarSky from "../shared/StarSky";
import { callApi } from "../shared/api";
import type { ClubDetail, Position } from "../shared/clubs";
import { isAdmin, type User } from "../shared/types";
import { useApi } from "../shared/useApi";
import Footer from "./Footer";
import Field from "./FormField";
import MemberOrb from "./MemberOrb";
import PhoneField from "./PhoneField";
import Navbar from "./Navbar";
import "./AuthPage.css";
import "./AccountPage.css";

type Notice = { kind: "success" | "error"; text: string } | null;

const SECTIONS = [
  { id: "informations", label: "Mes informations" },
  { id: "club", label: "Club et poste" },
  { id: "mot-de-passe", label: "Mot de passe" },
  { id: "suppression", label: "Supprimer le compte" },
];

export default function AccountPage({
  user,
  onUserChange,
  onLogout,
}: {
  user: User;
  onUserChange: (user: User | null) => void;
  onLogout?: () => void;
}) {
  return (
    <div className="sb-page d-flex flex-column min-vh-100">
      <StarSky />
      <Navbar user={user} onLogout={onLogout} />
      <main className="container py-5">
        <header className="mb-4 mb-lg-5">
          <h1 className="sb-display sb-title sb-title-3d mb-3">Mon compte</h1>
          <p className="fs-5 text-body-secondary m-0 sb-account-lead">
            Gardez votre profil de joueur à jour, changez votre mot de passe ou supprimez votre compte.
          </p>
        </header>

        <div className="sb-account-layout">
          <PlayerCard user={user} />

          <div className="sb-glass border sb-account-panel">
            <ProfileSection user={user} onUserChange={onUserChange} />
            <ClubSection user={user} onUserChange={onUserChange} />
            <PasswordSection />
            <DeleteSection onDeleted={() => onUserChange(null)} />
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

// Carte du joueur : ce que les autres membres voient de lui, mise à jour dès l'enregistrement.
function PlayerCard({ user }: { user: User }) {
  const admin = isAdmin(user);
  return (
    <aside className="sb-glass border sb-player-card d-flex flex-column align-items-center text-center" aria-label="Votre profil de joueur">
      <div className="sb-player-orbit">
        <MemberOrb user={user} size={104} />
        <span className="sb-player-orbit__moon" aria-hidden="true" />
      </div>

      <p className="sb-display sb-player-pseudo">{user.pseudo}</p>
      <p className="mb-1 fw-bold">{user.prenom} {user.nom}</p>
      <p className="mb-0 text-body-secondary">{user.planete}, district {user.district}</p>
      {user.poste ? <p className="mt-2 mb-0 fw-bold sb-accent-text">{user.poste}</p> : null}

      {admin ? (
        <div className="sb-player-admin">
          <p className="mb-2">
            <span className="sb-role-tag">Administrateur</span>
          </p>
          <Link className="btn btn-outline-secondary rounded-pill px-3 w-100" to="/admin">
            Ouvrir l'administration
          </Link>
        </div>
      ) : null}

      <nav className="sb-player-nav" aria-label="Sections du compte">
        {SECTIONS.map((section) => (
          <a key={section.id} href={`#${section.id}`}>{section.label}</a>
        ))}
      </nav>
    </aside>
  );
}

function ProfileSection({ user, onUserChange }: { user: User; onUserChange: (user: User) => void }) {
  const [notice, setNotice] = useState<Notice>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const payload = {
      nom: formData.get("nom"),
      prenom: formData.get("prenom"),
      pseudo: formData.get("pseudo"),
      email: formData.get("email"),
      telephone: formData.get("telephone"),
      anneeNaissance: formData.get("anneeNaissance") ? Number(formData.get("anneeNaissance")) : null,
      planete: formData.get("planete"),
      district: formData.get("district"),
    };

    setIsSubmitting(true);
    setNotice(null);
    const result = await callApi<{ user: User }>("/api/account", "PATCH", payload);
    setIsSubmitting(false);

    if (result.ok) {
      onUserChange(result.data.user);
      setNotice({ kind: "success", text: "Modifications enregistrées." });
    } else {
      setNotice({ kind: "error", text: result.error ?? "Impossible d'enregistrer les modifications. Réessayez." });
    }
  }

  return (
    <Section id="informations" title="Mes informations" intro="Votre pseudo apparaît à côté de vos réservations et dans votre club.">
      <form className="sb-auth-form d-grid gap-3" onSubmit={handleSubmit} onInput={() => setNotice(null)}>
        <div className="sb-auth-row">
          <Field idPrefix="account" label="Prénom" name="prenom" autoComplete="given-name" defaultValue={user.prenom} required />
          <Field idPrefix="account" label="Nom" name="nom" autoComplete="family-name" defaultValue={user.nom} required />
        </div>
        <div className="sb-auth-row">
          <Field idPrefix="account" label="Pseudo" name="pseudo" autoComplete="nickname" minLength={3} defaultValue={user.pseudo} required />
          <Field idPrefix="account" label="Adresse e-mail" name="email" type="email" autoComplete="email" defaultValue={user.email} required />
        </div>
        <div className="sb-auth-row">
          <PhoneField idPrefix="account" defaultValue={user.telephone ?? ""} />
          <Field
            idPrefix="account"
            label="Année de naissance (facultatif)"
            name="anneeNaissance"
            type="number"
            min={1900}
            max={new Date().getFullYear()}
            autoComplete="bday-year"
            defaultValue={user.anneeNaissance ?? ""}
          />
        </div>
        <div className="sb-auth-row">
          <Field idPrefix="account" label="Planète / système" name="planete" defaultValue={user.planete} required />
          <Field idPrefix="account" label="District" name="district" defaultValue={user.district} required />
        </div>
        <Actions notice={notice}>
          <button className="btn btn-primary rounded-pill px-4 sb-raised sb-account-submit" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Enregistrement..." : "Enregistrer les modifications"}
          </button>
        </Actions>
      </form>
    </Section>
  );
}

// Le poste se choisit ici ; le club et l'équipe, sur la page du club.
function ClubSection({ user, onUserChange }: { user: User; onUserChange: (user: User) => void }) {
  const { data, error } = useApi<{ positions: Position[] }>(
    "/api/account/positions",
    "Impossible de charger les postes. Rechargez la page.",
  );
  const [notice, setNotice] = useState<Notice>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const choice = new FormData(event.currentTarget).get("positionId");
    setIsSubmitting(true);
    setNotice(null);
    const result = await callApi<{ user: User }>("/api/account/position", "PATCH", {
      positionId: choice ? Number(choice) : null,
    });
    setIsSubmitting(false);

    if (result.ok) {
      onUserChange(result.data.user);
      setNotice({ kind: "success", text: "Poste enregistré." });
    } else {
      setNotice({ kind: "error", text: result.error ?? "Impossible d'enregistrer le poste. Réessayez." });
    }
  }

  return (
    <Section id="club" title="Club et poste" intro="Votre poste est affiché à côté de votre pseudo sur la page de votre club.">
      {user.clubId === null ? (
        <p>Vous n'avez pas encore de club. <Link className="fw-bold text-decoration-underline" to="/clubs">Choisir un club</Link></p>
      ) : (
        <CurrentClub clubId={user.clubId} teamId={user.equipeId} />
      )}
      {error ? (
        <p className="sb-account-result sb-account-result--error" role="alert">{error}</p>
      ) : !data ? (
        <p className="text-body-secondary m-0">Chargement des postes...</p>
      ) : (
        <form className="sb-auth-form d-grid gap-3" onSubmit={handleSubmit} onChange={() => setNotice(null)}>
          <div className="sb-account-half sb-auth-field">
            <label htmlFor="account-position">Poste</label>
            <select
              id="account-position"
              name="positionId"
              className="form-control form-select"
              defaultValue={data.positions.find((position) => position.name === user.poste)?.id ?? ""}
            >
              <option value="">Ne pas indiquer de poste</option>
              {data.positions.map((position) => (
                <option key={position.id} value={position.id}>{position.name}</option>
              ))}
            </select>
          </div>
          <Actions notice={notice}>
            <button className="btn btn-primary rounded-pill px-4 sb-raised sb-account-submit" type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Enregistrement..." : "Enregistrer le poste"}
            </button>
          </Actions>
        </form>
      )}
    </Section>
  );
}

function CurrentClub({ clubId, teamId }: { clubId: number; teamId: number | null }) {
  const { data, error } = useApi<{ club: ClubDetail }>(`/api/clubs?id=${clubId}`, "Impossible de charger votre club.");
  if (error) return <p className="sb-account-result sb-account-result--error mb-3" role="alert">{error}</p>;
  if (!data) return <p className="text-body-secondary">Chargement du club...</p>;

  const team = data.club.teams.find((item) => item.id === teamId);
  return (
    <p className="text-break">
      <span className="fw-bold">{data.club.name}</span>
      {team ? `, ${team.name}` : ", sans équipe"}.{" "}
      <Link className="fw-bold text-decoration-underline" to={`/clubs/${clubId}`}>Changer sur la page du club</Link>
    </p>
  );
}

function PasswordSection() {
  const [notice, setNotice] = useState<Notice>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);

    if (formData.get("nouveauMotDePasse") !== formData.get("confirmation")) {
      setNotice({ kind: "error", text: "Les deux nouveaux mots de passe ne sont pas identiques." });
      return;
    }

    setIsSubmitting(true);
    setNotice(null);
    const result = await callApi("/api/account/password", "POST", {
      motDePasseActuel: formData.get("motDePasseActuel"),
      nouveauMotDePasse: formData.get("nouveauMotDePasse"),
    });
    setIsSubmitting(false);

    if (result.ok) {
      form.reset();
      setNotice({ kind: "success", text: "Mot de passe changé." });
    } else {
      setNotice({ kind: "error", text: result.error ?? "Impossible de changer le mot de passe. Réessayez." });
    }
  }

  return (
    <Section id="mot-de-passe" title="Mot de passe" intro="Au moins 8 caractères. Vous restez connecté après le changement.">
      <form className="sb-auth-form d-grid gap-3" onSubmit={handleSubmit}>
        <div className="sb-account-half">
          <Field idPrefix="account" label="Mot de passe actuel" name="motDePasseActuel" type="password" autoComplete="current-password" required />
        </div>
        <div className="sb-auth-row">
          <Field idPrefix="account" label="Nouveau mot de passe" name="nouveauMotDePasse" type="password" autoComplete="new-password" minLength={8} required />
          <Field idPrefix="account" label="Confirmer le nouveau" name="confirmation" type="password" autoComplete="new-password" minLength={8} required />
        </div>
        <Actions notice={notice}>
          <button className="btn btn-primary rounded-pill px-4 sb-raised sb-account-submit" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Changement..." : "Changer le mot de passe"}
          </button>
        </Actions>
      </form>
    </Section>
  );
}

// Suppression en deux temps : le bouton déplie la confirmation par mot de passe.
function DeleteSection({ onDeleted }: { onDeleted: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    setIsSubmitting(true);
    setNotice(null);
    const result = await callApi("/api/account", "DELETE", { motDePasse: formData.get("motDePasse") });
    setIsSubmitting(false);

    if (result.ok) {
      onDeleted();
      window.location.href = "/";
    } else {
      setNotice({ kind: "error", text: result.error ?? "Impossible de supprimer le compte. Réessayez." });
    }
  }

  return (
    <Section
      id="suppression"
      title="Supprimer le compte"
      intro="Votre profil et vos réservations sont effacés. Vos commandes restent enregistrées, sans votre nom."
      danger
    >
      {confirming ? (
        <form className="sb-auth-form sb-account-confirm d-grid gap-3" onSubmit={handleSubmit}>
          <div className="sb-account-half">
            <Field
              idPrefix="account-delete"
              label="Mot de passe, pour confirmer"
              name="motDePasse"
              type="password"
              autoComplete="current-password"
              autoFocus
              required
            />
          </div>
          <Actions notice={notice}>
            <button className="btn sb-btn-danger rounded-pill px-4" type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Suppression..." : "Supprimer définitivement"}
            </button>
            <button
              className="btn btn-outline-secondary rounded-pill px-4"
              type="button"
              onClick={() => {
                setConfirming(false);
                setNotice(null);
              }}
            >
              Garder mon compte
            </button>
          </Actions>
        </form>
      ) : (
        <button
          className="btn sb-btn-danger-outline rounded-pill px-4"
          type="button"
          onClick={() => setConfirming(true)}
        >
          Supprimer mon compte
        </button>
      )}
    </Section>
  );
}

function Section({
  id,
  title,
  intro,
  danger = false,
  children,
}: {
  id: string;
  title: string;
  intro: string;
  danger?: boolean;
  children: ReactNode;
}) {
  return (
    <section id={id} className={`sb-account-section ${danger ? "sb-account-section--danger" : ""}`} aria-labelledby={`${id}-title`}>
      <div className="sb-account-section__head">
        <h2 id={`${id}-title`} className="sb-display sb-account-section__title">{title}</h2>
        <p className="text-body-secondary mb-0">{intro}</p>
      </div>
      {children}
    </section>
  );
}

// Bouton(s) d'action et message de résultat, sur la même ligne.
function Actions({ notice, children }: { notice: Notice; children: ReactNode }) {
  return (
    <div className="sb-account-actions d-flex flex-wrap align-items-center mt-2">
      {children}
      <p
        className={`sb-account-result ${notice ? `sb-account-result--${notice.kind}` : ""}`}
        role="status"
        aria-live="polite"
      >
        {notice?.text}
      </p>
    </div>
  );
}

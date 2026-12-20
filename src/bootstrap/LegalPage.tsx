// Mentions légales (#83) : éditeur, contact, hébergeurs, données personnelles et cookie de session.
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import StarSky from "../shared/StarSky";
import type { User } from "../shared/types";
import Footer from "./Footer";
import Navbar from "./Navbar";
import "./LegalPage.css";

export default function LegalPage({ user = null, onLogout }: { user?: User | null; onLogout?: () => void }) {
  return (
    <div className="sb-page d-flex flex-column min-vh-100">
      <StarSky />
      <Navbar user={user} onLogout={onLogout} />
      <main className="container py-5">
        <header className="mb-4 mb-lg-5">
          <h1 className="sb-display sb-title sb-title-3d sb-title--long mb-3">Mentions légales</h1>
          <p className="fs-5 text-body-secondary m-0 sb-legal-lead">
            BasketInSpace est un projet étudiant. La fédération, ses clubs, ses matchs et sa boutique sont
            fictifs : aucun achat n'est réel.
          </p>
        </header>

        <div className="sb-glass border sb-legal-panel">
          <Section id="editeur" title="Éditeur">
            <p>
              Ce site est édité par l'équipe 4 du projet PGL 2026-2027 : Tanguy DECORDE, Edgar FLAUD, Cyrian
              GOMME et Oliver WEST, qui en assurent ensemble la direction de la publication. Il est réalisé
              dans un cadre pédagogique, sans but commercial.
            </p>
          </Section>

          <Section id="contact" title="Contact">
            <p>
              Adresse indiquée : <span className="fw-bold">contact@basketinspace.galaxy</span>. Comme le
              téléphone et l'adresse du pied de page, elle fait partie de l'univers fictif du site : elle ne
              reçoit aucun message.
            </p>
          </Section>

          <Section id="hebergement" title="Hébergement">
            <dl className="sb-legal-hosts m-0">
              <dt>Site et API</dt>
              <dd>
                Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis
                (<a href="https://vercel.com" rel="noreferrer">vercel.com</a>). Les fonctions de l'API
                s'exécutent dans la région de Paris.
              </dd>
              <dt>Base de données</dt>
              <dd>
                Turso, service de Supabase Pte. Ltd., 65 Chulia Street #38-02/03, OCBC Centre, Singapour
                049513 (<a href="https://turso.tech" rel="noreferrer">turso.tech</a>).
              </dd>
            </dl>
          </Section>

          <Section id="donnees" title="Données personnelles">
            <h3 className="sb-legal-subtitle">Ce qui est enregistré</h3>
            <ul>
              <li>
                Votre compte : nom, prénom, pseudo, adresse e-mail, planète et district ; le téléphone et
                l'année de naissance, seulement si vous les indiquez. Le mot de passe n'est jamais enregistré
                en clair, seulement sous une forme qui ne permet pas de le retrouver.
              </li>
              <li>Votre vie au club : club, équipe, poste, et rôles (propriétaire, coach, arbitre, admin).</li>
              <li>Vos inscriptions aux entraînements et vos places de spectateur.</li>
              <li>Vos commandes dans la boutique.</li>
            </ul>

            <h3 className="sb-legal-subtitle">À quoi elles servent</h3>
            <p>
              Uniquement au fonctionnement du site : vous connecter, gérer les clubs, les équipes, les
              entraînements, les matchs et leurs scores. Elles ne sont ni vendues, ni utilisées pour de la
              publicité, et le site ne mesure pas son audience. Sur la page d'un club, tout le monde voit le
              pseudo, l'équipe, le poste et les rôles de ses membres ; le pseudo de l'arbitre apparaît sur ses
              matchs ; le coach d'une équipe voit qui est inscrit à ses entraînements. Votre nom et votre
              e-mail ne sont visibles que des administrateurs du site, qui gèrent les comptes ; votre téléphone
              et votre année de naissance ne sont affichés à personne d'autre que vous.
            </p>

            <h3 className="sb-legal-subtitle">Les consulter, les modifier, les supprimer</h3>
            <p className="mb-0">
              Tout se fait depuis <Link to="/compte">Mon compte</Link> : vos informations y sont affichées et
              modifiables. « Supprimer mon compte » efface votre profil, vos inscriptions et vos réservations ;
              vos commandes sont conservées, sans votre nom. Sans suppression, les données sont conservées
              tant que le compte existe.
            </p>
          </Section>

          <Section id="cookies" title="Cookies">
            <p className="mb-0">
              Le site n'utilise qu'un seul cookie : le cookie de session, posé quand vous vous connectez, valable
              7 jours et effacé à la déconnexion. Il est nécessaire au fonctionnement du site et ne sert à
              aucun suivi ; il ne demande donc pas de consentement. Le choix du thème clair ou sombre est
              mémorisé dans votre navigateur (stockage local), sans être envoyé au serveur.
            </p>
          </Section>
        </div>
      </main>
      <Footer />
    </div>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className="sb-legal-section" aria-labelledby={id}>
      <h2 id={id} className="sb-display fs-5 mb-3">{title}</h2>
      {children}
    </section>
  );
}

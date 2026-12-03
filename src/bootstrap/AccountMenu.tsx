// Menu du compte dans la navbar : la pastille du membre ouvre un petit panneau
// (Mon compte, Mes réservations, Administration pour les admins, Se déconnecter).
// Sur grand écran le panneau flotte sous la capsule ; dans le menu mobile il s'insère dans la liste.
import { useEffect, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { ChevronDownIcon } from "../shared/Icons";
import { isAdmin, type User } from "../shared/types";
import MemberOrb from "./MemberOrb";

export default function AccountMenu({ user, onLogout }: { user: User; onLogout?: () => void }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const { pathname } = useLocation();
  const onAccountPage = pathname === "/compte" || pathname === "/admin";

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const close = () => setOpen(false);
  const itemClass = ({ isActive }: { isActive: boolean }) => `sb-account-pop__item ${isActive ? "active" : ""}`;

  return (
    <div className="sb-account-menu" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className={`sb-account-chip ${onAccountPage ? "active" : ""}`}
        aria-expanded={open}
        aria-controls="sb-account-pop"
        onClick={() => setOpen((o) => !o)}
      >
        <MemberOrb user={user} size={32} />
        <span className="sb-account-chip__name">{user.pseudo}</span>
        <span className="sb-account-chip__caret"><ChevronDownIcon /></span>
      </button>

      {open ? (
        <div id="sb-account-pop" className="sb-account-pop sb-glass border">
          <p className="sb-account-pop__who">
            <span className="fw-bold">{user.prenom} {user.nom}</span>
            <span className="sb-account-pop__email">{user.email}</span>
          </p>
          <NavLink className={itemClass} to="/compte" onClick={close}>Mon compte</NavLink>
          <NavLink className={itemClass} to="/reservation" onClick={close}>Mes réservations</NavLink>
          {isAdmin(user) ? (
            <NavLink className={itemClass} to="/admin" onClick={close}>Administration</NavLink>
          ) : null}
          <button
            type="button"
            className="sb-account-pop__item sb-account-pop__logout"
            onClick={() => {
              close();
              onLogout?.();
            }}
          >
            Se déconnecter
          </button>
        </div>
      ) : null}
    </div>
  );
}

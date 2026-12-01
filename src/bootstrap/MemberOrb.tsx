// Pastille d'un membre : un petit ballon-planète portant ses initiales.
// Sa couleur dit le rôle : gris des orbites pour un membre, orange pour un admin.
import type { CSSProperties } from "react";
import type { User } from "../shared/types";

type OrbUser = Pick<User, "prenom" | "nom" | "pseudo" | "role">;

function initials(user: OrbUser): string {
  const fromName = `${user.prenom.trim().charAt(0)}${user.nom.trim().charAt(0)}`;
  return (fromName || user.pseudo.slice(0, 2)).toLocaleUpperCase("fr");
}

export default function MemberOrb({ user, size = 36 }: { user: OrbUser; size?: number }) {
  return (
    <span
      className={`sb-orb ${user.role === "ADMIN" ? "sb-orb--admin" : ""}`}
      style={{ "--sb-orb-size": `${size}px` } as CSSProperties}
      aria-hidden="true"
    >
      {initials(user)}
    </span>
  );
}

// Logo d'un club, ou ses initiales sur un ballon-planète s'il n'en a pas.
import { useState, type CSSProperties } from "react";

function initials(name: string): string {
  const words = name.split(/[\s'’-]+/).filter((word) => /^\p{Lu}/u.test(word));
  const letters = words.length > 1 ? words.map((word) => word.charAt(0)).join("") : name;
  return letters.slice(0, 2).toLocaleUpperCase("fr");
}

export default function ClubLogo({ name, logoUrl, size = 64 }: { name: string; logoUrl: string; size?: number }) {
  const [failedUrl, setFailedUrl] = useState("");

  // Le nom du club est toujours écrit à côté : le logo est décoratif.
  if (logoUrl && failedUrl !== logoUrl) {
    return <img className="sb-club-logo" src={logoUrl} alt="" width={size} height={size} onError={() => setFailedUrl(logoUrl)} />;
  }
  return (
    <span className="sb-orb sb-orb--admin" style={{ "--sb-orb-size": `${size}px` } as CSSProperties} aria-hidden="true">
      {initials(name)}
    </span>
  );
}

// US-06 : contacts, mentions légales, réseaux sociaux, copyright.
import { FOOTER_COLUMNS } from "../shared/content";
import { Link } from "react-router-dom";

// L'e-mail n'a pas d'espace : on autorise la coupure juste après l'@
// pour qu'il ne déborde pas sur la colonne voisine.
function breakAfterAt(label: string) {
  const at = label.indexOf("@");
  if (at === -1) return label;
  return (
    <span>
      {label.slice(0, at + 1)}
      <wbr />
      {label.slice(at + 1)}
    </span>
  );
}

export default function Footer() {
  return (
    <footer className="container pb-4">
      <div className="sb-glass sb-footer-panel border px-4 px-md-5 pt-5 pb-3">
        <div className="row g-4">
          <div className="col-sm-6 col-lg-3 d-flex flex-column gap-2">
            <span className="sb-display sb-brand">BasketInSpace</span>
            <span className="text-body-secondary">Le basket parmi les étoiles.</span>
          </div>
          {FOOTER_COLUMNS.map((col) => (
            <div className="col-sm-6 col-lg-3" key={col.title}>
              <h2 className="fs-6 fw-bold mb-2">{col.title}</h2>
              <ul className="list-unstyled m-0 text-body-secondary sb-foot-links">
                {col.items.map((item) => (
                  <li key={item.label}>
                    {item.href ? item.href.startsWith("#") ? <a href={item.href}>{item.label}</a> : <Link to={item.href}>{item.label}</Link> : breakAfterAt(item.label)}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="border-top mt-4 pt-3 mb-2 small text-body-secondary">
          © {new Date().getFullYear()} BasketInSpace. Tous droits réservés.
        </p>
      </div>
    </footer>
  );
}

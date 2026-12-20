// Liste des postes proposés aux membres, gérée par les admins (US-28).
import { useCallback, useState } from "react";
import { callApi } from "../shared/api";
import type { Position } from "../shared/clubs";
import { useApi } from "../shared/useApi";
import ConfirmModal from "./ConfirmModal";
import NameFormModal from "./NameFormModal";
import "./AccountPage.css";
import "./ClubsPage.css";

type Dialog = { kind: "create" } | { kind: "rename" | "delete"; position: Position } | null;

const URL = "/api/admin/positions";

export default function PositionsPanel() {
  const { data, error, reload } = useApi<{ positions: Position[] }>(
    "/api/account/positions",
    "Impossible de charger les postes. Rechargez la page.",
  );
  const [dialog, setDialog] = useState<Dialog>(null);
  const close = useCallback(() => setDialog(null), []);

  return (
    <section className="sb-glass border sb-account-panel mt-4" aria-labelledby="admin-positions">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3">
        <div>
          <h2 id="admin-positions" className="sb-display sb-account-section__title">Postes</h2>
          <p className="text-body-secondary m-0">Les coachs les attribuent à leurs joueurs, depuis la page de leur club.</p>
        </div>
        <button type="button" className="btn btn-primary rounded-pill px-3" onClick={() => setDialog({ kind: "create" })}>
          Ajouter un poste
        </button>
      </div>

      {error ? (
        <p className="sb-account-result sb-account-result--error" role="alert">{error}</p>
      ) : !data ? (
        <p className="text-body-secondary m-0">Chargement des postes...</p>
      ) : data.positions.length === 0 ? (
        <p className="text-body-secondary m-0">Aucun poste pour le moment.</p>
      ) : (
        <ul className="sb-club-rows list-unstyled m-0">
          {data.positions.map((position) => (
            <li key={position.id} className="d-flex flex-wrap align-items-center justify-content-between gap-2">
              <span className="fw-bold text-break">{position.name}</span>
              <span className="d-flex gap-2">
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm rounded-pill px-3"
                  aria-label={`Renommer le poste ${position.name}`}
                  onClick={() => setDialog({ kind: "rename", position })}
                >
                  Renommer
                </button>
                <button
                  type="button"
                  className="btn sb-btn-danger-outline btn-sm rounded-pill px-3"
                  aria-label={`Supprimer le poste ${position.name}`}
                  onClick={() => setDialog({ kind: "delete", position })}
                >
                  Supprimer
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}

      {dialog?.kind === "create" ? (
        <NameFormModal
          title="Nouveau poste"
          label="Nom du poste"
          submitLabel="Créer le poste"
          save={(name) => callApi(URL, "POST", { name })}
          onClose={close}
          onSaved={reload}
        />
      ) : dialog?.kind === "rename" ? (
        <NameFormModal
          title="Renommer le poste"
          label="Nom du poste"
          defaultValue={dialog.position.name}
          submitLabel="Enregistrer"
          save={(name) => callApi(URL, "PATCH", { id: dialog.position.id, name })}
          onClose={close}
          onSaved={reload}
        />
      ) : dialog ? (
        <ConfirmModal
          title="Supprimer le poste ?"
          confirmLabel="Oui, supprimer"
          run={() => callApi(URL, "DELETE", { id: dialog.position.id })}
          onClose={close}
          onDone={reload}
        >
          Le poste « {dialog.position.name} » sera retiré de la liste. Les membres qui l'ont choisi n'auront plus de poste.
        </ConfirmModal>
      ) : null}
    </section>
  );
}

// Modale avec les classes Bootstrap, mais pilotée par React (sans le JS de Bootstrap).
import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";

export default function Modal({
  labelledBy,
  onClose,
  closeOnBackdrop = true,
  header,
  children,
}: {
  labelledBy: string;
  onClose: () => void;
  /** À désactiver pour un formulaire : un clic à côté effacerait la saisie. */
  closeOnBackdrop?: boolean;
  header: ReactNode;
  children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);

  // Clavier : la modale reçoit le focus à l'ouverture, puis le rend à l'élément
  // qui l'a ouverte (un match, un événement du calendrier...).
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!dialogRef.current?.contains(document.activeElement)) dialogRef.current?.focus();
    return () => opener?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.classList.add("modal-open");
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.classList.remove("modal-open");
    };
  }, [onClose]);

  // Rendue dans <body> : un parent avec backdrop-filter (les panneaux en verre) servirait sinon de
  // repère à position: fixed et couperait la modale à ses bords.
  return createPortal(
    <>
      <div
        className="modal fade show d-block sb-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        onClick={closeOnBackdrop ? onClose : undefined}
      >
        <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
          <div ref={dialogRef} tabIndex={-1} className="modal-content sb-glass border p-2">
            <div className="modal-header border-0 pb-0">
              {header}
              <button type="button" className="sb-icon-btn ms-auto" aria-label="Fermer" onClick={onClose}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                  strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>
            {children}
          </div>
        </div>
      </div>
      <div className="modal-backdrop fade show" />
    </>,
    document.body,
  );
}

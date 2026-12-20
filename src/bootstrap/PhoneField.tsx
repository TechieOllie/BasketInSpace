// Champ téléphone des pages d'inscription et de compte (US-08, US-29, #58).
// Mise en forme pendant la saisie : les lettres sont refusées, la longueur est bornée
// et les chiffres sont groupés par deux. Le serveur refait la vérification.
import { useLayoutEffect, useRef, useState, type ChangeEvent } from "react";
import { formatPhone, INVALID_PHONE_MESSAGE, isValidPhone, PHONE_EXAMPLE, PHONE_MAX_LENGTH } from "../shared/phone";

/** Nombre de chiffres (et de + ) avant la position pos. */
function countKept(value: string, pos: number): number {
  return value.slice(0, pos).replace(/[^\d+]/g, "").length;
}

/** Position juste après le n-ième chiffre (ou + ) de value. */
function positionAfter(value: string, kept: number): number {
  if (kept === 0) return 0;
  let seen = 0;
  for (let i = 0; i < value.length; i++) {
    if (/[\d+]/.test(value[i]) && ++seen === kept) return i + 1;
  }
  return value.length;
}

export default function PhoneField({
  label = "Téléphone (facultatif)",
  defaultValue = "",
  idPrefix = "auth",
}: {
  label?: string;
  defaultValue?: string;
  idPrefix?: string;
}) {
  const id = `${idPrefix}-telephone`;
  const inputRef = useRef<HTMLInputElement>(null);
  // Valeur déjà enregistrée affichée telle quelle : elle n'est reformatée qu'à la saisie.
  const [value, setValue] = useState(defaultValue);
  const caret = useRef<number | null>(null);

  useLayoutEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    // Bloque l'envoi du formulaire avec le message du navigateur tant que le numéro est incomplet.
    input.setCustomValidity(value === "" || isValidPhone(value) ? "" : INVALID_PHONE_MESSAGE);
    if (caret.current !== null && document.activeElement === input) {
      input.setSelectionRange(caret.current, caret.current);
    }
    caret.current = null;
  }, [value]);

  function onChange(event: ChangeEvent<HTMLInputElement>) {
    const typed = event.target.value;
    let kept = countKept(typed, event.target.selectionStart ?? typed.length);
    let source = typed;

    // Effacer une espace ne changerait rien après mise en forme : on efface le chiffre avant.
    const inputType = (event.nativeEvent as InputEvent).inputType;
    if (inputType === "deleteContentBackward" && formatPhone(typed) === value && kept > 0) {
      const at = positionAfter(typed, kept);
      source = typed.slice(0, at - 1) + typed.slice(at);
      kept -= 1;
    }

    const formatted = formatPhone(source);
    caret.current = positionAfter(formatted, Math.min(kept, countKept(formatted, formatted.length)));
    setValue(formatted);
  }

  return (
    <div className="sb-auth-field">
      <label htmlFor={id}>{label}</label>
      <input
        ref={inputRef}
        className="form-control"
        id={id}
        name="telephone"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        maxLength={PHONE_MAX_LENGTH}
        placeholder="06 12 34 56 78"
        aria-describedby={`${id}-aide`}
        value={value}
        onChange={onChange}
      />
      <small id={`${id}-aide`} className="sb-auth-hint d-block mt-1 text-body-secondary">{PHONE_EXAMPLE}</small>
    </div>
  );
}

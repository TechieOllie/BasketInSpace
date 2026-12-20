// Champ de formulaire commun aux pages de connexion et de compte.
// Un champ mot de passe a un bouton pour afficher ce qu'on tape, et le masquer de nouveau.
import { useState } from "react";
import { EyeIcon, EyeOffIcon } from "../shared/Icons";

export default function FormField({
  label,
  name,
  type = "text",
  autoComplete,
  required = false,
  minLength,
  min,
  max,
  defaultValue,
  autoFocus,
  idPrefix = "auth",
}: {
  label: string;
  name: string;
  type?: string;
  autoComplete?: string;
  required?: boolean;
  minLength?: number;
  min?: number;
  max?: number;
  defaultValue?: string | number;
  autoFocus?: boolean;
  idPrefix?: string;
}) {
  const id = `${idPrefix}-${name}`;
  const [visible, setVisible] = useState(false);
  const password = type === "password";

  const input = (
    <input
      className="form-control"
      id={id}
      name={name}
      type={password && visible ? "text" : type}
      autoComplete={autoComplete}
      required={required}
      minLength={minLength}
      min={min}
      max={max}
      defaultValue={defaultValue}
      autoFocus={autoFocus}
    />
  );

  return (
    <div className="sb-auth-field">
      <label htmlFor={id}>{label}</label>
      {password ? (
        <div className="sb-password">
          {input}
          <button
            type="button"
            className="sb-password__toggle"
            aria-controls={id}
            aria-pressed={visible}
            aria-label="Afficher le mot de passe"
            title={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
            onClick={() => setVisible((shown) => !shown)}
          >
            {visible ? <EyeOffIcon /> : <EyeIcon />}
          </button>
        </div>
      ) : input}
    </div>
  );
}

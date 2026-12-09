// Champ de formulaire commun aux pages de connexion et de compte.
export default function FormField({
  label,
  name,
  type = "text",
  autoComplete,
  required = false,
  minLength,
  pattern,
  title,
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
  /** Expression régulière que la valeur doit respecter (attribut HTML pattern). */
  pattern?: string;
  /** Aide affichée par le navigateur quand la valeur ne respecte pas pattern. */
  title?: string;
  min?: number;
  max?: number;
  defaultValue?: string | number;
  autoFocus?: boolean;
  idPrefix?: string;
}) {
  const id = `${idPrefix}-${name}`;
  return (
    <div className="sb-auth-field">
      <label htmlFor={id}>{label}</label>
      <input
        className="form-control"
        id={id}
        name={name}
        type={type}
        autoComplete={autoComplete}
        required={required}
        minLength={minLength}
        pattern={pattern}
        title={title}
        min={min}
        max={max}
        defaultValue={defaultValue}
        autoFocus={autoFocus}
      />
    </div>
  );
}

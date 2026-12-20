// Champ de formulaire commun aux pages de connexion et de compte.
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
        min={min}
        max={max}
        defaultValue={defaultValue}
        autoFocus={autoFocus}
      />
    </div>
  );
}

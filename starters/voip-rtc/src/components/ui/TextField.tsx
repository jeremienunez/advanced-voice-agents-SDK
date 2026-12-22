import type { InputHTMLAttributes } from "react";

export function TextField({
  hint,
  label,
  onValueChange,
  ...inputProps
}: Omit<InputHTMLAttributes<HTMLInputElement>, "onChange"> & {
  hint?: string;
  label: string;
  onValueChange: (value: string) => void;
}) {
  return (
    <label className="field">
      <span className="fieldLabel">{label}</span>
      <input
        {...inputProps}
        onChange={(event) => onValueChange(event.target.value)}
      />
      {hint ? <span className="fieldHint">{hint}</span> : null}
    </label>
  );
}

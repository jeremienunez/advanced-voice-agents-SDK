import type { InputHTMLAttributes } from "react";
import { FieldMessage } from "./FieldMessage.js";
import { useFieldError } from "./use-field-error.js";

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
  const { error, id, props, recheck } = useFieldError();
  return (
    <label className="field">
      <span className="fieldLabel">{label}</span>
      <input
        {...inputProps}
        {...props}
        onChange={(event) => {
          onValueChange(event.target.value);
          recheck(event.target);
        }}
      />
      <FieldMessage id={id}>{error}</FieldMessage>
      {hint ? <span className="fieldHint">{hint}</span> : null}
    </label>
  );
}

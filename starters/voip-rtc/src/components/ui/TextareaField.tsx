import type { TextareaHTMLAttributes } from "react";
import { FieldMessage } from "./FieldMessage.js";
import { useFieldError } from "./use-field-error.js";

export function TextareaField({
  hint,
  label,
  onValueChange,
  rows = 3,
  ...textareaProps
}: Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "onChange"> & {
  hint?: string;
  label: string;
  onValueChange: (value: string) => void;
}) {
  const { error, id, props, recheck } = useFieldError();
  return (
    <label className="field">
      <span className="fieldLabel">{label}</span>
      <textarea
        {...textareaProps}
        rows={rows}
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

import type { TextareaHTMLAttributes } from "react";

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
  return (
    <label className="field">
      <span className="fieldLabel">{label}</span>
      <textarea
        {...textareaProps}
        rows={rows}
        onChange={(event) => onValueChange(event.target.value)}
      />
      {hint ? <span className="fieldHint">{hint}</span> : null}
    </label>
  );
}

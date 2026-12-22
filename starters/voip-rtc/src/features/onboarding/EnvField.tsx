import type { OnboardingEnvField } from "../../domain/onboarding/types.js";

export function EnvField({
  field,
  onChange,
  value,
}: {
  field: OnboardingEnvField;
  onChange: (value: string) => void;
  value: string;
}) {
  return (
    <label className="field" id={`env-${field.name}`}>
      <span className="fieldLabel">{field.label}</span>
      {field.options ? (
        <select
          name={field.name}
          onChange={(event) => onChange(event.target.value)}
          value={value}
        >
          {field.options.map((option) => (
            <option key={option} value={option}>{option.replaceAll("_", " ")}</option>
          ))}
        </select>
      ) : (
        <input
          autoComplete="off"
          name={field.name}
          onChange={(event) => onChange(event.target.value)}
          placeholder={field.secret
            ? field.maskedValue ?? "Not set"
            : field.defaultValue}
          type={field.secret ? "password" : "text"}
          value={value}
        />
      )}
      <span className="fieldHint">
        {field.description} <code>{field.name}</code>
      </span>
    </label>
  );
}

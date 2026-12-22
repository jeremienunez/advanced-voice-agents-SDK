import type {
  OnboardingEnvGroup,
  OnboardingState,
} from "../../domain/onboarding/types.js";

export const envGroups: Array<{ id: OnboardingEnvGroup; label: string }> = [
  { id: "voice", label: "Voice" },
  { id: "builder", label: "Builder" },
  { id: "knowledge", label: "Knowledge" },
  { id: "infra", label: "Infrastructure and learning" },
  { id: "auth", label: "Access" },
];

export function initialValues(state: OnboardingState): Record<string, string> {
  return Object.fromEntries(state.env.fields.map((field) => [
    field.name,
    field.secret ? "" : field.value ?? field.defaultValue ?? "",
  ]));
}

/** Empty secrets are left out: saving must never erase a stored key. */
export function valuesToSave(
  state: OnboardingState,
  values: Record<string, string>,
): Record<string, string> {
  return Object.fromEntries(
    state.env.fields
      .filter((field) => !field.secret || values[field.name]?.trim())
      .map((field) => [field.name, values[field.name] ?? ""]),
  );
}

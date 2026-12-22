export type TextControl = HTMLInputElement | HTMLTextAreaElement;

const MISSING = "Fill this in to continue.";

/** The browser accepts a required field that only holds spaces: we do not.
    Returns what is wrong, or null. */
export function fieldProblem(control: TextControl): string | null {
  control.setCustomValidity(control.required && !control.value.trim() ? MISSING : "");
  return control.validity.valid ? null : control.validationMessage;
}

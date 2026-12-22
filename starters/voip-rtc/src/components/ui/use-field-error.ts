import { useId, useState, type FocusEvent, type FormEvent } from "react";
import { fieldProblem, type TextControl } from "./field-validity.js";

/** Says what is wrong late, when the field is left or the form is sent, and
    takes it back as soon as it is right. */
export function useFieldError() {
  const id = useId();
  const [error, setError] = useState<string | null>(null);

  return {
    error,
    id,
    /** Call it with every change. */
    recheck: (control: TextControl) => {
      if (error && !fieldProblem(control)) setError(null);
    },
    props: {
      "aria-describedby": error ? id : undefined,
      "aria-invalid": error ? true : undefined,
      onBlur: ({ currentTarget }: FocusEvent<TextControl>) => {
        /* an empty field may simply not be reached yet */
        if (currentTarget.value) setError(fieldProblem(currentTarget));
      },
      onInvalid: (event: FormEvent<TextControl>) => {
        event.preventDefault();
        setError(fieldProblem(event.currentTarget));
      },
    },
  };
}

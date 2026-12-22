import { useEffect, useRef, type ReactNode } from "react";
import { fieldProblem, type TextControl } from "./field-validity.js";
import { trackFieldRing } from "./field-ring.js";
import "./styles/form-motion.css";

/** A form whose focus ring travels between its fields. An incomplete form is
    not sent: the ring goes to the first field to fill in. */
export function MotionForm({
  children,
  className = "",
  onSubmit,
}: {
  children: ReactNode;
  className?: string;
  /** Leave out when the fields apply as they change. */
  onSubmit?: () => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const ringRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const form = formRef.current;
    const ring = ringRef.current;
    return form && ring ? trackFieldRing(form, ring) : undefined;
  }, []);

  return (
    <form
      className={`motionForm ${className}`.trim()}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const form = event.currentTarget;
        form.querySelectorAll<TextControl>("[required]").forEach(fieldProblem);
        /* tells every field to show what is missing */
        if (form.checkValidity()) return onSubmit?.();
        form.querySelector<HTMLElement>(":is(input, select, textarea):invalid")?.focus();
      }}
      ref={formRef}
    >
      <i aria-hidden="true" className="fieldRing" ref={ringRef} />
      {children}
    </form>
  );
}

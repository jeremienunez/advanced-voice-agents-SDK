import { useEffect, useState } from "react";

/** Opens and closes under a field. The last words stay while it closes. */
export function FieldMessage({ children, id }: { children: string | null; id: string }) {
  const [words, setWords] = useState(children);

  useEffect(() => {
    if (children) setWords(children);
  }, [children]);

  return (
    <span className={children ? "fieldMessage open" : "fieldMessage"} id={id} role="status">
      <span>{children ?? words}</span>
    </span>
  );
}

import { useEffect, useRef } from "react";
import { Button } from "../../../../components/ui/Button.js";
import { Notice } from "../../../../components/ui/Notice.js";
import type { KnowledgeDocument } from "../../../../domain/builder/knowledge.js";

export function DocumentViewer({
  document: item,
  error,
  onClose,
}: {
  document: KnowledgeDocument;
  error: string | null;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      aria-label={item.name}
      className="documentViewer"
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
      ref={ref}
    >
      <header>
        <h2>{item.name}</h2>
        <Button aria-label="Close" icon="close" onClick={onClose} variant="ghost" />
      </header>
      {error ? <Notice tone="error">{error}</Notice> : null}
      <pre>{item.text?.trim() || "This document has no readable text."}</pre>
    </dialog>
  );
}

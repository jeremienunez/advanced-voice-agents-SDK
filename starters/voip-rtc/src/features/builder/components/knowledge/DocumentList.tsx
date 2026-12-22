import { useState } from "react";
import { fetchKnowledgeDocument } from "../../../../api/builderApi.js";
import { Icon } from "../../../../components/ui/Icon.js";
import type { KnowledgeDocument } from "../../../../domain/builder/knowledge.js";
import {
  formatDocumentMetadata,
  formatFileSize,
} from "../../../../domain/shared/document-format.js";
import { DocumentViewer } from "./DocumentViewer.js";

export function DocumentList({
  apiBase,
  documents,
  draftId,
}: {
  apiBase: string;
  documents: KnowledgeDocument[];
  draftId?: string;
}) {
  const [opened, setOpened] = useState<KnowledgeDocument | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function open(item: KnowledgeDocument) {
    setError(null);
    if (item.text || !draftId) {
      setOpened(item);
      return;
    }
    setLoadingId(item.id);
    try {
      const response = await fetchKnowledgeDocument(apiBase, draftId, item.id);
      setOpened(response.document);
    } catch (reason) {
      setOpened(item);
      setError(reason instanceof Error ? reason.message : "The document did not open.");
    } finally {
      setLoadingId(null);
    }
  }

  if (documents.length === 0) return null;

  return (
    <>
      <ul className="documentList">
        {documents.map((item) => (
          <li key={item.id}>
            <button
              disabled={loadingId === item.id}
              onClick={() => void open(item)}
              type="button"
            >
              <Icon name="document" />
              <strong>{item.name}</strong>
              <span className={item.error ? "failed" : undefined}>
                {item.error ?? [
                  item.kind === "web_research" ? "Web research" : item.kind.toUpperCase(),
                  formatFileSize(item.sizeBytes),
                  formatDocumentMetadata(item),
                ].filter(Boolean).join(", ")}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {opened ? (
        <DocumentViewer document={opened} error={error} onClose={() => setOpened(null)} />
      ) : null}
    </>
  );
}

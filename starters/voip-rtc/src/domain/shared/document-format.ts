import type { KnowledgeDocument } from "../builder/knowledge.js";

export function formatDocumentMetadata(document: KnowledgeDocument): string {
  const { columns, rowCount } = document.metadata ?? {};
  return [
    typeof rowCount === "number" ? `${rowCount} rows` : "",
    Array.isArray(columns) ? `${columns.length} columns` : "",
  ].filter(Boolean).join(", ");
}

export function formatFileSize(bytes: number | undefined): string {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

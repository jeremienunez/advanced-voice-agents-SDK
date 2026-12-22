import type { ChangeEvent } from "react";
import { Icon } from "../../../../components/ui/Icon.js";

const ACCEPT =
  ".txt,.md,.pdf,.xlsx,text/plain,text/markdown,application/pdf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

/** The input covers the whole zone, so a drop needs no handler of its own. */
export function DocumentDrop({
  busy,
  onUpload,
}: {
  busy: boolean;
  onUpload: (event: ChangeEvent<HTMLInputElement>) => Promise<void>;
}) {
  return (
    <label className={busy ? "documentDrop busy" : "documentDrop"}>
      <Icon name="upload" size={22} />
      <strong>Drop files here, or browse</strong>
      <small>PDF, Excel, Markdown or text</small>
      <input
        accept={ACCEPT}
        disabled={busy}
        multiple
        name="knowledgeDocuments"
        onChange={(event) => void onUpload(event)}
        type="file"
      />
    </label>
  );
}

import { postJson } from "./http.js";

export type PendingActionDecision = "approve" | "reject";

const IDENTITY_PARAMS = ["tenantId", "userId", "planId"];

/** Decides as the same person who opened the voice session: in local mode that
    identity travels in the WebSocket URL. */
export function decidePendingAction(input: {
  apiBase: string;
  voiceWsUrl: string;
  pendingActionId: string;
  decision: PendingActionDecision;
}): Promise<unknown> {
  const { apiBase, voiceWsUrl, pendingActionId, decision } = input;
  const url = new URL(
    `${apiBase}/runtime/pending-actions/${encodeURIComponent(pendingActionId)}/${decision}`,
  );
  const session = new URL(voiceWsUrl);
  for (const name of IDENTITY_PARAMS) {
    const value = session.searchParams.get(name);
    if (value) url.searchParams.set(name, value);
  }
  return postJson(url.toString(), {});
}

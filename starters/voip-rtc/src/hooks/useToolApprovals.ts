import type { ToolCallEntry } from "@voiceagentsdk/core/client/browser";
import { useEffect, useState } from "react";
import { DEFAULT_BUILDER_URL } from "../api/constants.js";
import {
  decidePendingAction,
  type PendingActionDecision,
} from "../api/pendingActionsApi.js";
import {
  toolApprovalViews,
  type ToolApproval,
  type ToolApprovalDecision,
} from "../domain/runtime/tool-approvals.js";

export function useToolApprovals(
  toolCalls: readonly ToolCallEntry[],
  voiceWsUrl: string,
) {
  const [decisions, setDecisions] = useState<Record<string, ToolApprovalDecision>>({});
  const [now, setNow] = useState(() => Date.now());
  const views = toolApprovalViews(toolCalls, decisions, now);
  const hasDeadline = views.some((view) => view.remainingMs !== null);

  useEffect(() => {
    if (!hasDeadline) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [hasDeadline]);

  function record(decision: ToolApprovalDecision): void {
    setDecisions((current) => ({ ...current, [decision.approval.id]: decision }));
  }

  async function decide(
    approval: ToolApproval,
    decision: PendingActionDecision,
  ): Promise<void> {
    record({ status: "sending", approval });
    try {
      await decidePendingAction({
        apiBase: import.meta.env.VITE_BUILDER_API_URL ?? DEFAULT_BUILDER_URL,
        voiceWsUrl,
        pendingActionId: approval.id,
        decision,
      });
      record({ status: "settled", approval });
    } catch (error) {
      record({
        status: "failed",
        approval,
        error: error instanceof Error ? error.message : "The decision was not recorded",
      });
    }
  }

  return {
    views,
    decide,
    dismiss: (approval: ToolApproval) => record({ status: "settled", approval }),
  };
}

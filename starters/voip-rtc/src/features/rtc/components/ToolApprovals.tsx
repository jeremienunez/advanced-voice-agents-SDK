import type { ToolCallEntry } from "@voiceagentsdk/core/client/browser";
import { useToolApprovals } from "../../../hooks/useToolApprovals.js";
import { ToolApprovalCard } from "./ToolApprovalCard.js";

export function ToolApprovals({
  toolCalls,
  voiceWsUrl,
}: {
  toolCalls: readonly ToolCallEntry[];
  voiceWsUrl: string;
}) {
  const { views, decide, dismiss } = useToolApprovals(toolCalls, voiceWsUrl);

  return (
    <section className="toolApprovals" aria-label="Actions to approve" aria-live="polite">
      {views.map((view) => (
        <ToolApprovalCard
          key={view.approval.id}
          view={view}
          onApprove={() => void decide(view.approval, "approve")}
          onReject={() => void decide(view.approval, "reject")}
          onDismiss={() => dismiss(view.approval)}
        />
      ))}
    </section>
  );
}

import type { ToolCallEntry } from "@voiceagentsdk/core/client/browser";

/** One action the agent wants to take and a person has to decide on. */
export interface ToolApproval {
  id: string;
  toolName: string;
  arguments: Array<{ name: string; value: string }>;
  reason?: string;
  expiresAt?: string;
}

export type ToolApprovalDecision =
  | { status: "sending"; approval: ToolApproval }
  | { status: "failed"; approval: ToolApproval; error: string }
  | { status: "settled"; approval: ToolApproval };

export interface ToolApprovalView {
  approval: ToolApproval;
  isSending: boolean;
  /** Time left to decide; null when there is no deadline. */
  remainingMs: number | null;
  error: string | null;
  /** False once the server will not accept a decision anymore. */
  canDecide: boolean;
}

const MAX_VALUE_LENGTH = 160;

/** What is still on the table: the calls waiting for an answer, plus the ones
    whose decision failed, until the person has read why. */
export function toolApprovalViews(
  toolCalls: readonly ToolCallEntry[],
  decisions: Readonly<Record<string, ToolApprovalDecision>>,
  now: number,
): ToolApprovalView[] {
  const waiting = toolCalls.flatMap((call) => {
    const approval = approvalFromToolCall(call);
    return approval ? [approval] : [];
  });
  const waitingIds = new Set(waiting.map((approval) => approval.id));
  const closed = Object.values(decisions).flatMap((decision) => {
    return decision.status === "failed" && !waitingIds.has(decision.approval.id)
      ? [decision.approval]
      : [];
  });

  return [...waiting, ...closed].flatMap((approval) => {
    const decision = decisions[approval.id];
    if (decision?.status === "settled") return [];
    const remainingMs = approval.expiresAt
      ? Math.max(0, Date.parse(approval.expiresAt) - now)
      : null;
    return [{
      approval,
      isSending: decision?.status === "sending",
      remainingMs,
      error: decision?.status === "failed" ? decision.error : null,
      canDecide: waitingIds.has(approval.id) && remainingMs !== 0,
    }];
  });
}

function approvalFromToolCall(call: ToolCallEntry): ToolApproval | null {
  if (call.status !== "awaiting_confirmation" || !call.confirmation) return null;
  return {
    id: call.confirmation.pendingActionId,
    toolName: call.name,
    arguments: readableArguments(call.arguments),
    reason: call.confirmation.reason,
    expiresAt: call.confirmation.expiresAt,
  };
}

/** People approve what they read: every argument is listed, long ones are cut
    visibly. */
function readableArguments(value: unknown): ToolApproval["arguments"] {
  if (!value || typeof value !== "object") return [];
  return Object.entries(value).map(([name, item]) => ({
    name,
    value: shorten(typeof item === "string" ? item : JSON.stringify(item) ?? String(item)),
  }));
}

function shorten(text: string): string {
  return text.length > MAX_VALUE_LENGTH ? `${text.slice(0, MAX_VALUE_LENGTH)}…` : text;
}

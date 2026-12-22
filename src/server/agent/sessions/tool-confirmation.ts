import type {
  PendingToolCall,
  SessionContext,
  ToolConfirmationResolution,
} from "../types/session.types.js";

export interface ToolConfirmationEnvelope {
  status: "confirmation_required";
  pendingActionId: string;
  toolName: string;
  /** What will run once approved; a validator may have changed the model's. */
  arguments?: Record<string, unknown>;
  reason?: string;
  expiresAt?: string;
}

/** Recognizes the policy engine result that parks a call behind approval. */
export function confirmationEnvelope(
  result: unknown,
): ToolConfirmationEnvelope | null {
  if (!result || typeof result !== "object") return null;
  const envelope = result as Partial<Record<keyof ToolConfirmationEnvelope, unknown>>;
  if (
    envelope.status !== "confirmation_required" ||
    typeof envelope.pendingActionId !== "string" ||
    typeof envelope.toolName !== "string"
  ) {
    return null;
  }
  return {
    status: "confirmation_required",
    pendingActionId: envelope.pendingActionId,
    toolName: envelope.toolName,
    arguments: optionalRecord(envelope.arguments),
    reason: optionalString(envelope.reason),
    expiresAt: optionalString(envelope.expiresAt),
  };
}

export function findCallAwaitingConfirmation(
  context: SessionContext,
  pendingActionId: string,
): PendingToolCall | null {
  for (const call of context.pendingToolCalls.values()) {
    if (
      call.status === "awaiting_confirmation" &&
      confirmationEnvelope(call.result)?.pendingActionId === pendingActionId
    ) {
      return call;
    }
  }
  return null;
}

/** Maps the server-side decision to what the client sees and what the model
    is told. The model only ever learns the outcome, never the approval path. */
export function applyConfirmationResolution(
  call: PendingToolCall,
  resolution: ToolConfirmationResolution,
): { finished: PendingToolCall; providerResult: unknown } {
  if (resolution.status === "executed") {
    return {
      finished: { ...call, status: "completed", result: resolution.result },
      providerResult: resolution.result,
    };
  }
  const reason = resolution.reason ?? DEFAULT_REASONS[resolution.status];
  return {
    finished: { ...call, status: "failed", result: undefined, error: reason },
    providerResult: { status: resolution.status, error: reason },
  };
}

const DEFAULT_REASONS = {
  rejected: "The user rejected this action. It was not executed.",
  expired: "The confirmation request expired. The action was not executed.",
  failed: "The approved action failed to execute.",
} as const;

function optionalString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function optionalRecord(value: unknown): Record<string, unknown> | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  return value as Record<string, unknown>;
}

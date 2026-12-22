import type {
  AuthTicketIdentity,
  PendingActionPort,
  PendingActionRecord,
} from "@voiceagentsdk/core/sdk";
import type {
  ToolConfirmationResolution,
  ToolExecutionPolicyEngine,
  VoiceSessionTool,
  VoiceSessionToolContext,
} from "@voiceagentsdk/core/server";
import type { BuilderRequestContext } from "../builder/types.js";
import { PendingActionDecisionError } from "../runtime/pending-actions.js";

export interface RuntimePendingActionApprovalService {
  approve(
    pendingActionId: string,
    context: BuilderRequestContext,
  ): Promise<unknown>;
  reject(
    pendingActionId: string,
    context: BuilderRequestContext,
  ): Promise<PendingActionRecord>;
}

export interface RuntimePendingActionApprovalOptions {
  pendingActions: PendingActionPort;
  toolPolicyEngine: ToolExecutionPolicyEngine;
  resolveTools(
    pending: PendingActionRecord,
  ): readonly VoiceSessionTool[] | Promise<readonly VoiceSessionTool[]>;
  /** Tells the live voice session, if it is still there, how the call ended. */
  notifySession?(
    sessionId: string,
    resolution: ToolConfirmationResolution,
  ): Promise<unknown>;
}

export function createRuntimePendingActionApprovalService(
  options: RuntimePendingActionApprovalOptions,
): RuntimePendingActionApprovalService {
  return {
    async approve(pendingActionId, context) {
      const pending = await requireUndecidedAction(options, pendingActionId, context);
      /* resolved first: a missing tool must not consume the approval */
      const tool = await requirePendingTool(options, pending);
      await decide(options, pending, "approved");
      try {
        const result = await options.toolPolicyEngine.executeApprovedPendingAction({
          pendingActionId: pending.id,
          tool,
          context: toolContextFromPending(pending),
        });
        await notify(options, pending, {
          pendingActionId: pending.id,
          status: "executed",
          result,
        });
        return result;
      } catch (error) {
        const reason = errorMessage(error);
        await recordFailure(options.pendingActions, pending.id, reason);
        await notify(options, pending, {
          pendingActionId: pending.id,
          status: "failed",
          reason,
        });
        throw new PendingActionDecisionError(
          "tool_failed",
          `Approved action "${pending.toolName}" failed: ${reason}`,
        );
      }
    },

    async reject(pendingActionId, context) {
      const pending = await requireUndecidedAction(options, pendingActionId, context);
      const rejected = await decide(options, pending, "rejected");
      await notify(options, pending, {
        pendingActionId: pending.id,
        status: "rejected",
        reason: "The user declined this action.",
      });
      return rejected;
    },
  };
}

/** Unknown and foreign actions answer alike, so ids cannot be probed. */
async function requireUndecidedAction(
  options: RuntimePendingActionApprovalOptions,
  pendingActionId: string,
  context: BuilderRequestContext,
): Promise<PendingActionRecord> {
  const { pendingActions } = options;
  if (!pendingActions.get) {
    throw new Error("PendingActionPort.get is required for approval");
  }
  const pending = await pendingActions.get(pendingActionId);
  if (!pending || !isOwnedBy(pending, context.identity)) {
    throw new PendingActionDecisionError(
      "not_found",
      `Pending action "${pendingActionId}" was not found`,
    );
  }
  if (pending.status === "expired") {
    await notify(options, pending, {
      pendingActionId: pending.id,
      status: "expired",
      reason: "The confirmation request expired.",
    });
  }
  assertUndecided(pending);
  return pending;
}

function isOwnedBy(
  pending: PendingActionRecord,
  identity: AuthTicketIdentity | undefined,
): boolean {
  return Boolean(identity) &&
    pending.tenantId === identity?.tenantId &&
    (!pending.userId || pending.userId === identity?.userId);
}

function assertUndecided(pending: PendingActionRecord): void {
  if (pending.status === "confirmation_required") return;
  throw new PendingActionDecisionError(
    "conflict",
    `Pending action "${pending.id}" is no longer awaiting confirmation (${pending.status})`,
  );
}

async function decide(
  options: RuntimePendingActionApprovalOptions,
  pending: PendingActionRecord,
  status: "approved" | "rejected",
): Promise<PendingActionRecord> {
  const { pendingActions } = options;
  if (!pendingActions.resolve) {
    throw new Error("PendingActionPort.resolve is required for approval");
  }
  try {
    return await pendingActions.resolve({ id: pending.id, status });
  } catch (error) {
    /* someone else decided in between: a conflict, not a store failure */
    const latest = await pendingActions.get?.(pending.id);
    if (latest) assertUndecided(latest);
    throw error;
  }
}

/** The engine records failures of the tool itself, not of the checks before it. */
async function recordFailure(
  pendingActions: PendingActionPort,
  id: string,
  reason: string,
): Promise<void> {
  try {
    const latest = await pendingActions.get?.(id);
    if (latest?.status !== "approved") return;
    await pendingActions.resolve?.({ id, status: "failed", reason });
  } catch (error) {
    console.error("[pending-actions] could not record a failed action", {
      id,
      error: errorMessage(error),
    });
  }
}

/** The decision already stands: a voice session that cannot be reached must not
    turn it into an error. */
async function notify(
  options: RuntimePendingActionApprovalOptions,
  pending: PendingActionRecord,
  resolution: ToolConfirmationResolution,
): Promise<void> {
  try {
    await options.notifySession?.(pending.sessionId, resolution);
  } catch (error) {
    console.error("[pending-actions] could not notify the voice session", {
      id: pending.id,
      error: errorMessage(error),
    });
  }
}

async function requirePendingTool(
  options: RuntimePendingActionApprovalOptions,
  pending: PendingActionRecord,
): Promise<VoiceSessionTool> {
  const tools = await options.resolveTools(pending);
  const tool = tools.find((candidate) => candidate.name === pending.toolName);
  if (!tool) {
    throw new PendingActionDecisionError(
      "conflict",
      `Tool "${pending.toolName}" is not available for this pending action anymore`,
    );
  }
  return tool;
}

function toolContextFromPending(
  pending: PendingActionRecord,
): VoiceSessionToolContext {
  return {
    sessionId: pending.sessionId,
    tenantId: pending.tenantId,
    userId: pending.userId,
    providerId: pending.providerId,
    agentId: metadataString(pending, "agentId"),
  };
}

function metadataString(
  pending: PendingActionRecord,
  key: string,
): string | undefined {
  const value = pending.metadata?.[key];
  return typeof value === "string" ? value : undefined;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

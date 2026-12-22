import type { PendingActionRecord } from "../../../sdk/types.js";
import type {
  VoiceSessionTool,
  VoiceSessionToolContext,
} from "../types/session.types.js";
import { firstSchemaViolation } from "./tool-argument-schema.js";

export function assertApprovedPendingAction(
  pending: PendingActionRecord,
  input: { tool: VoiceSessionTool; context: VoiceSessionToolContext },
): void {
  if (pending.status !== "approved") {
    throw new Error(`Pending action "${pending.id}" must be approved before execution`);
  }
  const context = input.context;
  const mismatches = [
    pending.sessionId !== context.sessionId ? "sessionId" : "",
    pending.tenantId && pending.tenantId !== context.tenantId ? "tenantId" : "",
    pending.userId && pending.userId !== context.userId ? "userId" : "",
    pending.providerId && pending.providerId !== context.providerId ? "providerId" : "",
    pending.toolName !== input.tool.name ? "toolName" : "",
  ].filter(Boolean);
  if (mismatches.length > 0) {
    throw new Error(
      `Pending action "${pending.id}" does not match execution context: ${mismatches.join(", ")}`,
    );
  }
}

export function validateArguments(
  tool: VoiceSessionTool,
  args: Record<string, unknown>,
): Record<string, unknown> {
  const schema = tool.parameters;
  if (schema.type && schema.type !== "object") {
    throw new Error(`Tool "${tool.name}" parameters must be an object schema`);
  }
  const violation = firstSchemaViolation(schema, args);
  if (violation) {
    const subject = violation.path ? `argument "${violation.path}"` : "arguments";
    throw new Error(`Tool "${tool.name}" ${subject} ${violation.message}`);
  }
  return { ...args };
}

export function requiresServerConfirmation(tool: VoiceSessionTool): boolean {
  if (tool.policy?.executionMode === "automatic") return false;
  const sideEffect = tool.policy?.sideEffect;
  return tool.policy?.executionMode === "confirmation" ||
    sideEffect === "write" ||
    sideEffect === "external_action" ||
    sideEffect === "handoff";
}

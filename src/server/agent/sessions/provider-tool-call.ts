import type { PendingToolCall } from "../types/session.types.js";
import type { ProviderFunctionCall } from "../types/transport.types.js";

export function createPendingToolCall(
  call: ProviderFunctionCall,
  args: Record<string, unknown>,
): PendingToolCall {
  return {
    callId: call.callId,
    toolName: call.name,
    arguments: args,
    startedAt: Date.now(),
    status: "pending",
  };
}

export function parseToolArguments(value: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(value) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // Keep malformed provider arguments visible to the tool callback.
  }
  return { raw: value };
}

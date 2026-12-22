import type {
  BrowserVoiceSessionSnapshot,
} from "@voiceagentsdk/core/client/browser";

type ToolCall = BrowserVoiceSessionSnapshot["toolCalls"][number];

export type ConversationItem =
  | {
      kind: "turn";
      id: string;
      role: "user" | "assistant";
      text: string;
      /** Still being transcribed. */
      partial: boolean;
      /** First line after someone else spoke: carries the speaker name. */
      opens: boolean;
    }
  | { kind: "tool"; id: string; tool: ToolCall };

/** Merges what was said and what was done into one timeline. A partial
    transcript disappears as soon as the same speaker has a later entry. */
export function conversationItems(
  snapshot: Pick<BrowserVoiceSessionSnapshot, "transcript" | "toolCalls">,
): ConversationItem[] {
  const turns = snapshot.transcript.filter((entry, index, all) => {
    return entry.text.trim() !== "" && (
      entry.isFinal ||
      !all.slice(index + 1).some((later) => later.role === entry.role)
    );
  });
  const timeline = [
    ...turns.map((turn) => ({ at: turn.timestamp, turn, tool: null })),
    ...snapshot.toolCalls.map((tool) => ({ at: tool.timestamp, turn: null, tool })),
  ].sort((a, b) => a.at - b.at);

  let speaker: string | null = null;
  return timeline.map(({ turn, tool }): ConversationItem => {
    if (tool) {
      speaker = null;
      return { kind: "tool", id: tool.id, tool };
    }
    const opens = turn.role !== speaker;
    speaker = turn.role;
    return {
      kind: "turn",
      id: turn.id,
      role: turn.role,
      text: turn.text,
      partial: !turn.isFinal,
      opens,
    };
  });
}

export function toolStatusLabel(status: ToolCall["status"]): string {
  switch (status) {
    case "awaiting_confirmation":
      return "Waiting for approval";
    case "completed":
      return "Done";
    case "failed":
      return "Failed";
    default:
      return "Running";
  }
}

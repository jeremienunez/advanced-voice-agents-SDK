import type {
  ServerVoiceMessage,
  VoiceLearningSummary,
} from "@voiceagentsdk/core/client/browser";

export interface EventLogEntry {
  id: string;
  label: string;
  detail: string;
  timestamp: string;
}

export function eventFromMessage(message: ServerVoiceMessage): EventLogEntry {
  return {
    id: crypto.randomUUID(),
    label: message.type,
    detail: summarizeMessage(message),
    timestamp: new Date().toLocaleTimeString(),
  };
}

function summarizeMessage(message: ServerVoiceMessage): string {
  switch (message.type) {
    case "session.started":
      return message.sessionId;
    case "session.ended":
      return `${message.summary.durationMs} ms`;
    case "learning.status":
      return summarizeLearningStatus(message.learning);
    case "session.error":
      return message.error.message;
    case "state.change":
      return message.state;
    case "transcript":
      return message.text;
    case "tool.call":
    case "tool.result":
      return [message.tool.name, message.tool.status].filter(Boolean).join(": ");
    default:
      return JSON.stringify(message);
  }
}

function summarizeLearningStatus(learning: VoiceLearningSummary): string {
  const detail = learning.message ?? learning.runId;
  switch (learning.status) {
    case "evaluated":
      return `evaluated: ${detail}`;
    case "pending_approval":
      return `pending approval: ${detail}`;
    case "rejected":
      return `rejected: ${detail}`;
    default:
      return `${learning.status}: ${detail}`;
  }
}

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

const MAX_EVENTS = 100;

/** Newest first. Successive partial transcripts are one line that grows. */
export function recordMessage(
  events: EventLogEntry[],
  message: ServerVoiceMessage,
): EventLogEntry[] {
  const entry = eventFromMessage(message);
  const growing = message.type === "transcript" &&
    events[0]?.label === PARTIAL_LABEL;
  return [entry, ...(growing ? events.slice(1) : events)].slice(0, MAX_EVENTS);
}

const PARTIAL_LABEL = "transcript.partial";

function eventFromMessage(message: ServerVoiceMessage): EventLogEntry {
  return {
    id: crypto.randomUUID(),
    label: message.type === "transcript" && !message.isFinal
      ? PARTIAL_LABEL
      : message.type,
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

import type { ServerVoiceMessage } from "../types.js";
import { addTranscript, completeToolCall, upsertToolCall } from "./snapshot.js";
import type { BrowserVoiceSessionSnapshot } from "./types.js";

export const ZERO_BANDS = [0, 0, 0, 0] as const;

const SILENT = { outputLevel: 0, outputBands: ZERO_BANDS } as const;

/** Folds one server message into the snapshot. Once the session has ended, late
    messages still complete the record but never reopen the session. */
export function reduceServerMessage(
  snapshot: BrowserVoiceSessionSnapshot,
  message: ServerVoiceMessage,
): BrowserVoiceSessionSnapshot {
  const hasEnded = snapshot.state === "ended";

  switch (message.type) {
    case "session.started":
      return {
        ...snapshot,
        ...SILENT,
        state: "listening",
        sessionId: message.sessionId,
        error: null,
      };
    case "session.ended":
      return {
        ...snapshot,
        ...SILENT,
        state: "ended",
        durationMs: message.summary.durationMs,
      };
    case "learning.status":
      return { ...snapshot, learning: message.learning };
    case "state.change":
      if (hasEnded) return snapshot;
      return message.state === "speaking"
        ? { ...snapshot, state: message.state }
        : { ...snapshot, ...SILENT, state: message.state };
    case "transcript":
      return addTranscript(snapshot, message);
    case "affect":
      return { ...snapshot, affect: { ...message.affect, at: Date.now() } };
    case "tool.call": {
      const next = upsertToolCall(snapshot, message);
      return hasEnded ? next : { ...next, state: "processing" };
    }
    case "tool.result":
      return completeToolCall(snapshot, message.tool);
    default:
      return snapshot;
  }
}

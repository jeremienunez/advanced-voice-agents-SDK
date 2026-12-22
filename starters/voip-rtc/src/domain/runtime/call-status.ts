import type {
  BrowserVoiceSessionSnapshot,
} from "@voiceagentsdk/core/client/browser";

export function isCallActive(state: BrowserVoiceSessionSnapshot["state"]): boolean {
  return state !== "idle" && state !== "ended" && state !== "error";
}

/** The client keeps its last snapshot once a call is over, and still adds
    the learning status to it. A call that never opened has nothing to recap. */
export function callRecap(
  snapshot: BrowserVoiceSessionSnapshot,
): BrowserVoiceSessionSnapshot | null {
  const isOver = snapshot.state === "ended" || snapshot.state === "error";
  return isOver && snapshot.sessionId !== null ? snapshot : null;
}

export function callStatusLabel(
  snapshot: Pick<BrowserVoiceSessionSnapshot, "state" | "isMuted">,
): string {
  if (snapshot.isMuted && isCallActive(snapshot.state)) {
    return "Your microphone is off";
  }
  switch (snapshot.state) {
    case "connecting":
      return "Connecting";
    case "listening":
    case "interrupted":
      return "Listening";
    case "speaking":
      return "Speaking";
    case "processing":
      return "Working on it";
    case "ended":
      return "Call ended";
    case "error":
      return "Call failed";
    default:
      return "Ready";
  }
}

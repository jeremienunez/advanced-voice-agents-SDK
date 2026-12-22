import type { BrowserVoiceSessionSnapshot } from "@voiceagentsdk/core/client/browser";
import {
  callRecap,
  callStatusLabel,
} from "../../../src/domain/runtime/call-status.js";
import { conversationItems } from "../../../src/domain/runtime/conversation.js";
import { recordMessage, type EventLogEntry } from "../../../src/domain/runtime/events.js";
import { initialSnapshot } from "../../../src/domain/runtime/config.js";

const results = [
  scenarioToolsAndTurnsShareOneTimeline(),
  scenarioFinalTranscriptReplacesItsPartial(),
  scenarioRecapAppearsOnceTheCallIsOver(),
  scenarioFailedConnectionLeavesNoRecap(),
  scenarioMutedCallSaysSo(),
  scenarioPartialTranscriptsAreOneEvent(),
];

console.log(JSON.stringify({ status: "ok", results }, null, 2));

function scenarioToolsAndTurnsShareOneTimeline(): string {
  const items = conversationItems({
    toolCalls: [{
      arguments: {}, id: "t1", name: "search", result: null, status: "executing", timestamp: 25,
    }],
    transcript: [turn("a", "user", 10), turn("b", "user", 20), turn("c", "assistant", 30)],
  });
  assert(items.map((item) => item.id).join() === "a,b,t1,c", "order must follow time");
  const opens = items.map((item) => item.kind === "turn" && item.opens);
  assert(opens.join() === "true,false,false,true", "a speaker is named once per run");
  return "tools-and-turns-share-one-timeline";
}

function scenarioFinalTranscriptReplacesItsPartial(): string {
  const partial = turn("p", "user", 10, false);
  const only = conversationItems({ toolCalls: [], transcript: [partial] });
  assert(only.length === 1, "a partial must show while it is the latest");
  const both = conversationItems({
    toolCalls: [],
    transcript: [partial, turn("f", "user", 20)],
  });
  assert(both.map((item) => item.id).join() === "f", "the final must replace it");
  return "final-transcript-replaces-its-partial";
}

function scenarioRecapAppearsOnceTheCallIsOver(): string {
  const live = snapshot({
    durationMs: 9000, sessionId: "s", state: "speaking", transcript: [turn("a", "user", 1)],
  });
  assert(callRecap(live) === null, "no recap during the call");
  const recap = callRecap({ ...live, state: "ended" });
  assert(recap?.transcript.length === 1, "the conversation must stay readable");
  assert(recap.durationMs === 9000, "the duration must be kept");
  assert(callRecap({ ...live, state: "error" }) !== null, "a dropped call has a recap too");
  return "recap-appears-once-the-call-is-over";
}

function scenarioFailedConnectionLeavesNoRecap(): string {
  const failed = snapshot({ error: "refused", state: "error" });
  assert(callRecap(failed) === null, "a call that never started has no recap");
  return "failed-connection-leaves-no-recap";
}

function scenarioMutedCallSaysSo(): string {
  assert(
    callStatusLabel({ isMuted: true, state: "listening" }) === "Your microphone is off",
    "a muted call must not claim to listen",
  );
  assert(
    callStatusLabel({ isMuted: true, state: "ended" }) === "Call ended",
    "mute no longer matters once the call is over",
  );
  return "muted-call-says-so";
}

function scenarioPartialTranscriptsAreOneEvent(): string {
  let events: EventLogEntry[] = [];
  for (const [text, isFinal] of [["He", false], ["Hello", false], ["Hello.", true]] as const) {
    events = recordMessage(events, { isFinal, role: "user", text, type: "transcript" });
  }
  assert(events.length === 1, "partials must collapse into their final");
  assert(events[0].detail === "Hello." && events[0].label === "transcript", "final wins");
  events = recordMessage(events, { state: "speaking", type: "state.change" });
  assert(events.length === 2 && events[0].label === "state.change", "newest first");
  return "partial-transcripts-are-one-event";
}

function turn(
  id: string,
  role: "user" | "assistant",
  timestamp: number,
  isFinal = true,
) {
  return { id, isFinal, role, text: id, timestamp };
}

function snapshot(
  overrides: Partial<BrowserVoiceSessionSnapshot>,
): BrowserVoiceSessionSnapshot {
  return { ...initialSnapshot, ...overrides };
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    console.error(JSON.stringify({ status: "error", error: message }, null, 2));
    process.exit(1);
  }
}

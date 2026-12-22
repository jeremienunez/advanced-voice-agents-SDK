import type { StepOutcome } from "../../../src/domain/builder/steps.js";
import { stepConnections, REVIEW_STEP } from "../../../src/domain/builder/step-connections.js";
import type { CompiledAgentSummary } from "../../../src/domain/builder/types.js";
import { callConnections } from "../../../src/domain/runtime/call-connections.js";
import { recordActivity } from "../../../src/domain/runtime/track-history.js";
import { initialSnapshot } from "../../../src/domain/runtime/config.js";
import type { Connection } from "../../../src/domain/shared/connection.js";
import { assert } from "../shared/assertions.js";

type Snapshot = typeof initialSnapshot;

const agent: CompiledAgentSummary = {
  createdAt: "2026-06-01T10:00:00.000Z",
  draftId: "draft",
  knowledge: { documentCount: 6, status: "compiled", strategy: "hybrid" },
  prompt: "",
  selectedTools: ["search_knowledge", "schedule_follow_up"],
};

const results = [
  scenarioNothingIsUsedBeforeTheCall(),
  scenarioTheSpeakingSideIsLive(),
  scenarioSearchingLightsTheDocumentsOnly(),
  scenarioApprovalMakesTheToolsTrackWait(),
  scenarioMissingKeyLeavesTheVoiceUnplugged(),
  scenarioLearningUsesTheMemoryTrack(),
  scenarioFinishedStepsFillTheirRow(),
  scenarioTheTapeRemembersTheCall(),
  scenarioRepeatedSnapshotsAddNothing(),
  scenarioHangingUpClosesEveryClip(),
];

console.log(JSON.stringify({ status: "ok", results }, null, 2));

function scenarioNothingIsUsedBeforeTheCall(): string {
  assert(states({}) === "you:open voice:plugged documents:plugged tools:plugged memory:plugged",
    "an idle agent shows its connections and no caller");
  const bare = callConnections({ agent: null, silent: false, snapshot: initialSnapshot, voice: "Gemini" });
  assert(line(bare, "documents").state === "open", "the default agent has no documents");
  return "nothing-is-used-before-the-call";
}

function scenarioTheSpeakingSideIsLive(): string {
  assert(states({ state: "listening" }).startsWith("you:live"), "the caller is heard");
  const speaking = states({ state: "speaking" });
  assert(speaking.startsWith("you:plugged voice:live"), "the agent speaks");
  const muted = lines({ isMuted: true, state: "listening" });
  assert(line(muted, "you").detail === "Muted", "a muted caller is not live");
  assert(line(muted, "you").state === "plugged", "but stays connected");
  return "the-speaking-side-is-live";
}

function scenarioSearchingLightsTheDocumentsOnly(): string {
  const searching = lines({ state: "processing", toolCalls: [tool("search_knowledge", "executing")] });
  assert(line(searching, "documents").state === "live", "documents are being read");
  assert(line(searching, "tools").state === "plugged", "no other tool runs");
  assert(line(searching, "tools").detail === "schedule follow up", "search is not listed twice");
  const done = lines({ toolCalls: [tool("search_knowledge", "completed")] });
  assert(line(done, "documents").state === "plugged", "a finished search goes quiet");
  return "searching-lights-the-documents-only";
}

function scenarioApprovalMakesTheToolsTrackWait(): string {
  const asking = lines({ toolCalls: [tool("schedule_follow_up", "awaiting_confirmation")] });
  assert(line(asking, "tools").state === "waiting", "the track waits until someone decides");
  return "approval-makes-the-tools-track-wait";
}

function scenarioMissingKeyLeavesTheVoiceUnplugged(): string {
  const voice = line(callConnections({ agent, silent: false, snapshot: initialSnapshot, voice: null }), "voice");
  assert(voice.state === "open" && voice.detail === "Key missing", "the missing key is named");
  return "missing-key-leaves-the-voice-unplugged";
}

function scenarioLearningUsesTheMemoryTrack(): string {
  const learning = { jobId: "j", queuedAt: "", runId: "r", status: "running" } as const;
  assert(line(lines({ learning, state: "ended" }), "memory").state === "live", "learning is visible");
  return "learning-uses-the-memory-track";
}

function scenarioFinishedStepsFillTheirRow(): string {
  const outcomes: Array<StepOutcome | null> = [
    { done: true, label: "Bakery" }, { done: false, label: "2 to settle" }, null, null, null, null,
  ];
  const wired = stepConnections(outcomes, 1, 1);
  assert(line(wired, "0").state === "plugged", "a settled purpose is plugged");
  assert(line(wired, "1").state === "waiting" && line(wired, "1").current === true, "open questions wait");
  assert(line(wired, "2").disabled === true, "a locked step cannot be opened");
  assert(!wired.some((item) => item.id === String(REVIEW_STEP)), "the review connects nothing");
  return "finished-steps-fill-their-row";
}

function scenarioTheTapeRemembersTheCall(): string {
  let clips = recordActivity([], lines({ state: "listening" }), 0);
  clips = recordActivity(clips, lines({ state: "processing", toolCalls: [tool("schedule_follow_up", "awaiting_confirmation")] }), 3);
  clips = recordActivity(clips, lines({ state: "processing", toolCalls: [tool("schedule_follow_up", "executing")] }), 5);
  clips = recordActivity(clips, lines({ state: "speaking" }), 6);
  const tape = clips.map((clip) => `${clip.connection}:${clip.from}-${clip.to ?? "now"}${clip.waiting ? "?" : ""}`);
  assert(tape.join(" ") === "you:0-3 tools:3-5? tools:5-6 voice:6-now",
    `the wait and the work are two clips, got ${tape.join(" ")}`);
  return "the-tape-remembers-the-call";
}

function scenarioRepeatedSnapshotsAddNothing(): string {
  const clips = recordActivity([], lines({ state: "speaking" }), 1);
  assert(recordActivity(clips, lines({ state: "speaking" }), 2) === clips, "the same activity is the same tape");
  const blink = recordActivity(clips, lines({ state: "processing" }), 1.05);
  assert(blink[0].to === 1.4, "a clip is long enough to be seen");
  return "repeated-snapshots-add-nothing";
}

function scenarioHangingUpClosesEveryClip(): string {
  const clips = recordActivity([], lines({ state: "listening", toolCalls: [tool("search_knowledge", "executing")] }), 0);
  assert(clips.length === 2, "two things can happen at once");
  assert(recordActivity(clips, [], 4).every((clip) => clip.to === 4), "nothing outlives the call");
  return "hanging-up-closes-every-clip";
}

function states(overrides: Partial<Snapshot>): string {
  return lines(overrides).map((item) => `${item.id}:${item.state}`).join(" ");
}

function lines(overrides: Partial<Snapshot>): Connection[] {
  return callConnections({
    agent,
    silent: false,
    snapshot: { ...initialSnapshot, ...overrides },
    voice: "Gemini Live, Puck",
  });
}

function line(items: Connection[], id: string): Connection {
  const found = items.find((item) => item.id === id);
  if (!found) throw new Error(`no line ${id}`);
  return found;
}

function tool(name: string, status: Snapshot["toolCalls"][number]["status"]) {
  return { arguments: {}, id: name, name, result: null, status, timestamp: 1 };
}

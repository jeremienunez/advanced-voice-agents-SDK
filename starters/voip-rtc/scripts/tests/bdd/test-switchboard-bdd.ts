import { layoutBoard } from "../../../src/components/switchboard/board-layout.js";
import type { StepOutcome } from "../../../src/domain/builder/steps.js";
import { builderLines, REVIEW_STEP } from "../../../src/domain/builder/wiring.js";
import type { CompiledAgentSummary } from "../../../src/domain/builder/types.js";
import { callLines } from "../../../src/domain/runtime/call-lines.js";
import { initialSnapshot } from "../../../src/domain/runtime/config.js";
import type { BoardLine } from "../../../src/domain/shared/board-line.js";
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
  scenarioApprovalMakesTheToolsLineWait(),
  scenarioMissingKeyLeavesTheVoiceUnplugged(),
  scenarioLearningUsesTheMemoryLine(),
  scenarioFinishedStepsPlugTheirCord(),
  scenarioBoardFitsItsBox(),
];

console.log(JSON.stringify({ status: "ok", results }, null, 2));

function scenarioNothingIsUsedBeforeTheCall(): string {
  assert(states({}) === "you:open documents:plugged tools:plugged memory:plugged voice:plugged",
    "an idle agent shows its connections and no caller");
  const bare = callLines({ agent: null, silent: false, snapshot: initialSnapshot, voice: "Gemini" });
  assert(line(bare, "documents").state === "open", "the default agent has no documents");
  return "nothing-is-used-before-the-call";
}

function scenarioTheSpeakingSideIsLive(): string {
  assert(states({ state: "listening" }).startsWith("you:live"), "the caller is heard");
  const speaking = states({ state: "speaking" });
  assert(speaking.startsWith("you:plugged") && speaking.endsWith("voice:live"), "the agent speaks");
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

function scenarioApprovalMakesTheToolsLineWait(): string {
  const asking = lines({ toolCalls: [tool("schedule_follow_up", "awaiting_confirmation")] });
  assert(line(asking, "tools").state === "waiting", "the line rings until someone decides");
  return "approval-makes-the-tools-line-wait";
}

function scenarioMissingKeyLeavesTheVoiceUnplugged(): string {
  const [voice] = callLines({ agent, silent: false, snapshot: initialSnapshot, voice: null }).slice(-1);
  assert(voice.state === "open" && voice.detail === "Key missing", "the missing key is named");
  return "missing-key-leaves-the-voice-unplugged";
}

function scenarioLearningUsesTheMemoryLine(): string {
  const learning = { jobId: "j", queuedAt: "", runId: "r", status: "running" } as const;
  assert(line(lines({ learning, state: "ended" }), "memory").state === "live", "learning is visible");
  return "learning-uses-the-memory-line";
}

function scenarioFinishedStepsPlugTheirCord(): string {
  const outcomes: Array<StepOutcome | null> = [
    { done: true, label: "Bakery" }, { done: false, label: "2 to settle" }, null, null, null, null,
  ];
  const wired = builderLines(outcomes, 1, 1);
  assert(line(wired, "0").state === "plugged", "a settled purpose is plugged");
  assert(line(wired, "1").state === "waiting" && line(wired, "1").current === true, "open questions ring");
  assert(line(wired, "2").disabled === true, "a locked step cannot be opened");
  assert(!wired.some((item) => item.id === String(REVIEW_STEP)), "the review connects nothing");
  return "finished-steps-plug-their-cord";
}

function scenarioBoardFitsItsBox(): string {
  for (const [width, height, count] of [[1100, 760, 5], [390, 360, 5], [340, 250, 3], [560, 600, 5]]) {
    const board = layoutBoard(width, height, count);
    assert(board.slots.length === count, "every line has a place");
    const { r, x, y } = board.window;
    assert(x - r >= 0 && x + r <= width && y - r >= 0, `the window fits in ${width}x${height}`);
    for (const { jack } of board.slots) {
      assert(jack.x > 12 && jack.x < width - 12 && jack.y < height - 20, `jacks fit in ${width}x${height}`);
      assert(Math.hypot(jack.x - x, jack.y - y) > r + 10, "a jack never sits on the window");
    }
  }
  assert(layoutBoard(1100, 760, 5).wide && !layoutBoard(390, 360, 5).wide, "phones get one row");
  return "board-fits-its-box";
}

function states(overrides: Partial<Snapshot>): string {
  return lines(overrides).map((item) => `${item.id}:${item.state}`).join(" ");
}

function lines(overrides: Partial<Snapshot>): BoardLine[] {
  return callLines({
    agent,
    silent: false,
    snapshot: { ...initialSnapshot, ...overrides },
    voice: "Gemini Live, Puck",
  });
}

function line(items: BoardLine[], id: string): BoardLine {
  const found = items.find((item) => item.id === id);
  if (!found) throw new Error(`no line ${id}`);
  return found;
}

function tool(name: string, status: Snapshot["toolCalls"][number]["status"]) {
  return { arguments: {}, id: name, name, result: null, status, timestamp: 1 };
}

import type { ServerVoiceMessage } from "@voiceagentsdk/core/client/browser";
import { waitForDecision } from "./demo-approvals.js";

type Turn = { say: string; role: "user" | "assistant"; affect?: "smile" | "thinking" };
type Line =
  | Turn
  | { tool: string; args: unknown; result: unknown; approval?: string };

const SCRIPT: Line[] = [
  { role: "assistant", say: "Hello, this is the Wine Route Concierge. Where would you like to go?", affect: "smile" },
  { role: "user", say: "We have one day around Bandol, and we prefer whites." },
  { args: { query: "white wine estates near Bandol, open Saturday" }, result: { passages: 3 }, tool: "search_knowledge" },
  { role: "assistant", say: "Bandol is known for its reds and rosés, but three estates near the coast make whites worth the trip. Do you want one with a view of the sea?", affect: "thinking" },
  { role: "user", say: "Yes, and somewhere we can have lunch." },
  { role: "assistant", say: "Then start at the estate above the bay, and eat there at half past twelve. Shall I send you the plan after the call?", affect: "smile" },
  { role: "user", say: "Please do." },
  {
    approval: "It sends a message to the caller.",
    args: { subject: "Day plan around Bandol", when: "today, 6 PM" },
    result: { status: "scheduled" },
    tool: "schedule_follow_up",
  },
];

const CONFIRMED: Turn = {
  affect: "smile",
  role: "assistant",
  say: "It will be in your messages this evening. Have a lovely day by the sea.",
};
const REFUSED: Turn = {
  role: "assistant",
  say: "I could not send the plan, so please write it down: estate at eleven, lunch at half past twelve.",
};

const WORD_MS = 210;
const APPROVAL_MS = 120_000;
const AUDIO_FRAME_MS = 60;
const SAMPLE_RATE = 24_000;

/** Stands in for the voice WebSocket: plays a scripted call, with a
    synthetic voice level so the figure speaks. No sound, no network. */
export class DemoVoiceSocket {
  static readonly CONNECTING = 0;
  static readonly OPEN = 1;
  static readonly CLOSING = 2;
  static readonly CLOSED = 3;
  binaryType = "arraybuffer";
  readyState: number = DemoVoiceSocket.CONNECTING;
  onopen: (() => void) | null = null;
  onmessage: ((event: { data: unknown }) => void) | null = null;
  onclose: ((event: { code: number; reason: string }) => void) | null = null;
  onerror: ((event: unknown) => void) | null = null;

  constructor(readonly url: string) {
    setTimeout(() => {
      this.readyState = DemoVoiceSocket.OPEN;
      this.onopen?.();
    }, 500);
  }

  send(data: unknown): void {
    if (typeof data !== "string") return;
    const message = JSON.parse(data) as { type: string };
    if (message.type === "session.start") void this.play();
    if (message.type === "session.end") this.close();
  }

  close(): void {
    if (this.readyState === DemoVoiceSocket.CLOSED) return;
    this.readyState = DemoVoiceSocket.CLOSED;
    this.onclose?.({ code: 1000, reason: "demo" });
  }

  private emit(message: ServerVoiceMessage): void {
    if (this.readyState === DemoVoiceSocket.OPEN) {
      this.onmessage?.({ data: JSON.stringify(message) });
    }
  }

  private async play(): Promise<void> {
    this.emit({ sessionId: `demo_${Date.now().toString(36)}`, type: "session.started" });
    await pause(700);
    for (const [index, line] of SCRIPT.entries()) {
      if (this.readyState !== DemoVoiceSocket.OPEN) return;
      if ("say" in line) await this.speak(line);
      else {
        const done = await this.useTool(line, `call_${index}`);
        if (line.approval) await this.speak(done ? CONFIRMED : REFUSED);
      }
      await pause(650);
    }
    const now = new Date().toISOString();
    this.emit({
      summary: { durationMs: 42_000, messageCount: 7, sessionId: "demo", toolCallCount: 2 },
      type: "session.ended",
    });
    for (const status of ["running", "evaluated", "applied"] as const) {
      this.emit({
        learning: {
          jobId: "demo",
          message: status === "applied"
            ? "It now knows this caller prefers whites and a sea view."
            : undefined,
          queuedAt: now,
          runId: "demo",
          status,
        },
        type: "learning.status",
      });
      await pause(1400);
    }
  }

  private async useTool(
    line: Extract<Line, { tool: string }>,
    callId: string,
  ): Promise<boolean> {
    const tool = { arguments: line.args, callId, name: line.tool };
    if (line.approval) {
      const pendingActionId = crypto.randomUUID();
      const expiresAt = new Date(Date.now() + APPROVAL_MS).toISOString();
      this.emit({
        tool: {
          ...tool,
          confirmation: { expiresAt, pendingActionId, reason: line.approval },
          status: "awaiting_confirmation",
        },
        type: "tool.call",
      });
      const decision = await Promise.race([
        waitForDecision(pendingActionId),
        pause(APPROVAL_MS).then(() => "reject" as const),
      ]);
      if (decision === "reject") {
        this.emit({
          tool: { callId, name: line.tool, result: { status: "rejected" }, status: "failed" },
          type: "tool.result",
        });
        return false;
      }
    }
    this.emit({ tool: { ...tool, status: "executing" }, type: "tool.call" });
    await pause(1300);
    this.emit({
      tool: { callId, name: line.tool, result: line.result, status: "completed" },
      type: "tool.result",
    });
    return true;
  }

  private async speak(line: Turn) {
    const agent = line.role === "assistant";
    this.emit({ state: agent ? "speaking" : "listening", type: "state.change" });
    if (line.affect) {
      this.emit({ affect: { intensity: 0.8, label: line.affect }, type: "affect" });
    }
    const words = line.say.split(" ");
    for (let count = 1; count <= words.length; count += 1) {
      this.emit({
        isFinal: count === words.length,
        role: line.role,
        text: words.slice(0, count).join(" "),
        type: "transcript",
      });
      for (let at = 0; agent && at < WORD_MS; at += AUDIO_FRAME_MS) {
        if (this.readyState !== DemoVoiceSocket.OPEN) return;
        this.onmessage?.({ data: voiceFrame(count) });
        await pause(AUDIO_FRAME_MS);
      }
      if (!agent) await pause(WORD_MS);
    }
    if (agent) this.emit({ state: "listening", type: "state.change" });
  }
}

/** One PCM16 frame shaped like a vowel, a different one for each word. */
function voiceFrame(seed: number): ArrayBuffer {
  const samples = new Int16Array(SAMPLE_RATE * AUDIO_FRAME_MS / 1000);
  const formant = [420, 620, 1100, 1900][seed % 4];
  const gain = 5200 + 5200 * Math.random();
  for (let index = 0; index < samples.length; index += 1) {
    const phase = (index / SAMPLE_RATE) * 2 * Math.PI;
    samples[index] = gain * (0.6 * Math.sin(phase * 180) + 0.4 * Math.sin(phase * formant));
  }
  return samples.buffer;
}

function pause(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

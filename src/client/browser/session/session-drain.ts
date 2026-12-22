import type { ServerVoiceMessage, VoiceLearningStatus } from "../types.js";

export interface SessionDrainTimings {
  /** Wait for "session.ended" once the client hung up. */
  endedMs: number;
  /** Wait for a first "learning.status" once the session ended. */
  learningStartMs: number;
  /** Wait between two learning updates. */
  learningStepMs: number;
}

const DEFAULT_TIMINGS: SessionDrainTimings = {
  endedMs: 5_000,
  learningStartMs: 2_000,
  learningStepMs: 60_000,
};

const SETTLED_LEARNING: ReadonlySet<VoiceLearningStatus> = new Set<VoiceLearningStatus>([
  "pending_approval",
  "applied",
  "rejected",
  "failed",
  "skipped",
]);

/** Keeps the socket open after a hang-up for as long as the server still has
    something to report: the session summary, then the learning updates. */
export class SessionDrain {
  private timer: ReturnType<typeof setTimeout> | null = null;
  private finished = false;

  constructor(
    private readonly onFinished: () => void,
    private readonly timings: SessionDrainTimings = DEFAULT_TIMINGS,
  ) {
    this.waitFor(timings.endedMs);
  }

  observe(message: ServerVoiceMessage): void {
    if (this.finished) return;
    if (message.type === "session.ended") {
      this.waitFor(this.timings.learningStartMs);
    } else if (message.type === "session.error") {
      this.finish();
    } else if (message.type === "learning.status") {
      if (SETTLED_LEARNING.has(message.learning.status)) this.finish();
      else this.waitFor(this.timings.learningStepMs);
    }
  }

  finish(): void {
    if (this.finished) return;
    this.cancel();
    this.onFinished();
  }

  cancel(): void {
    this.finished = true;
    if (this.timer) clearTimeout(this.timer);
  }

  private waitFor(delayMs: number): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.finish(), delayMs);
  }
}

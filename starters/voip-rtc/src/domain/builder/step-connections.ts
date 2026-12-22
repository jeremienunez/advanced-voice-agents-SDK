import type { Connection, TrackColor } from "../shared/connection.js";
import { builderSteps, type StepOutcome } from "./steps.js";

/** Every step but the review connects something, in the order it is built. */
const STEPS: Array<{ step: number; track: TrackColor }> = [
  { step: 0, track: "you" },
  { step: 1, track: "voice" },
  { step: 2, track: "documents" },
  { step: 3, track: "memory" },
  { step: 4, track: "tools" },
];

export const REVIEW_STEP = 5;

export function stepConnections(
  outcomes: ReadonlyArray<StepOutcome | null>,
  current: number,
  unlocked: number,
): Connection[] {
  return STEPS.map(({ track, step }) => {
    const outcome = outcomes[step];
    return {
      id: String(step),
      label: builderSteps[step].title,
      detail: outcome?.label ?? "Not connected",
      track,
      state: outcome?.done ? "plugged" : outcome ? "waiting" : "open",
      current: step === current,
      disabled: step > unlocked,
    };
  });
}

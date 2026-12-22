import type { BoardLine, CordColor } from "../shared/board-line.js";
import { builderSteps, type StepOutcome } from "./steps.js";

/** Every step but the review connects one line, in board order. */
const WIRING: Array<{ step: number; cord: CordColor }> = [
  { step: 0, cord: "you" },
  { step: 2, cord: "documents" },
  { step: 4, cord: "tools" },
  { step: 3, cord: "memory" },
  { step: 1, cord: "voice" },
];

export const REVIEW_STEP = 5;

export function builderLines(
  outcomes: ReadonlyArray<StepOutcome | null>,
  current: number,
  unlocked: number,
): BoardLine[] {
  return WIRING.map(({ cord, step }) => {
    const outcome = outcomes[step];
    return {
      id: String(step),
      label: builderSteps[step].title,
      detail: outcome?.label ?? "Not connected",
      cord,
      state: outcome?.done ? "plugged" : outcome ? "waiting" : "open",
      current: step === current,
      disabled: step > unlocked,
    };
  });
}

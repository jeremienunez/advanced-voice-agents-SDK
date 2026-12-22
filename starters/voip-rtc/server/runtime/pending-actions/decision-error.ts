export type PendingActionDecisionFailure = "not_found" | "conflict" | "tool_failed";

/** An expected refusal: its message is safe to show to the person deciding. */
export class PendingActionDecisionError extends Error {
  constructor(
    readonly failure: PendingActionDecisionFailure,
    message: string,
  ) {
    super(message);
    this.name = "PendingActionDecisionError";
  }
}

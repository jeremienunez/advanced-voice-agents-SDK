/** One cord between the agent and something it relies on. */
export type CordColor = "you" | "voice" | "documents" | "tools" | "memory";

/** open: nothing connected. waiting: someone has to act. */
export type LineState = "open" | "plugged" | "live" | "waiting";

export interface BoardLine {
  id: string;
  label: string;
  detail: string;
  cord: CordColor;
  state: LineState;
  /** The line being worked on. */
  current?: boolean;
  disabled?: boolean;
}

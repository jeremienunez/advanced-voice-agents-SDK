/** Something the agent relies on, and what happens on it. */
export type TrackColor = "you" | "voice" | "documents" | "tools" | "memory";

/** open: nothing connected. waiting: someone has to act. */
export type ConnectionState = "open" | "plugged" | "live" | "waiting";

export interface Connection {
  id: string;
  label: string;
  detail: string;
  track: TrackColor;
  state: ConnectionState;
  /** The one being worked on. */
  current?: boolean;
  disabled?: boolean;
}

export const CONNECTION_STATE_LABELS: Record<ConnectionState, string> = {
  open: "not connected",
  plugged: "connected",
  live: "in use",
  waiting: "waiting for you",
};

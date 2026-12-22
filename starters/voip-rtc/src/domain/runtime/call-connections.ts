import type { BrowserVoiceSessionSnapshot } from "@voiceagentsdk/core/client/browser";
import type { CompiledAgentSummary } from "../builder/types.js";
import type { Connection, ConnectionState } from "../shared/connection.js";
import { isCallActive } from "./call-status.js";

type ToolCall = BrowserVoiceSessionSnapshot["toolCalls"][number];

/** What the agent is connected to right now, in the order of the tracks. */
export function callConnections(input: {
  agent: CompiledAgentSummary | null;
  snapshot: BrowserVoiceSessionSnapshot;
  /** "Gemini Live, Puck", or null while no provider has a key. */
  voice: string | null;
  silent: boolean;
}): Connection[] {
  const { agent, silent, snapshot, voice } = input;
  const active = isCallActive(snapshot.state);
  const documents = agent?.knowledge?.documentCount ?? 0;
  const tools = (agent?.selectedTools ?? []).filter((name) => !readsDocuments(name));
  const running = snapshot.toolCalls.filter((call) => call.status !== "completed" && call.status !== "failed");

  return [
    { id: "you", label: "You", track: "you", ...yourLine(snapshot, active, silent) },
    {
      id: "voice",
      label: "Voice",
      track: "voice",
      detail: voice ?? "Key missing",
      state: voice === null ? "open" : snapshot.state === "speaking" ? "live" : "plugged",
    },
    {
      id: "documents",
      label: "Documents",
      track: "documents",
      detail: documents === 0 ? "None" : `${documents} to search`,
      state: toolLine(running.filter((call) => readsDocuments(call.name)), documents > 0),
    },
    {
      id: "tools",
      label: "Tools",
      track: "tools",
      detail: tools.length === 0 ? "None" : tools.map(readable).join(", "),
      state: toolLine(running.filter((call) => !readsDocuments(call.name)), tools.length > 0),
    },
    { id: "memory", label: "Memory", track: "memory", ...memoryLine(snapshot, agent) },
  ];
}

function yourLine(
  snapshot: BrowserVoiceSessionSnapshot,
  active: boolean,
  silent: boolean,
): { detail: string; state: ConnectionState } {
  if (!active) return { detail: "Not connected", state: "open" };
  if (snapshot.state === "connecting") return { detail: "Connecting", state: "waiting" };
  if (snapshot.isMuted) return { detail: "Muted", state: "plugged" };
  return {
    detail: silent ? "Silence" : "Microphone",
    state: snapshot.state === "speaking" || snapshot.state === "processing" ? "plugged" : "live",
  };
}

function memoryLine(
  snapshot: BrowserVoiceSessionSnapshot,
  agent: CompiledAgentSummary | null,
): { detail: string; state: ConnectionState } {
  switch (snapshot.learning?.status) {
    case "queued":
    case "running":
    case "evaluated":
      return { detail: "Learning", state: "live" };
    case "applied":
      return { detail: "Learned", state: "plugged" };
    case "pending_approval":
      return { detail: "Waits for you", state: "waiting" };
    default:
      return agent
        ? { detail: "After the call", state: "plugged" }
        : { detail: "None", state: "open" };
  }
}

function toolLine(running: ToolCall[], connected: boolean): ConnectionState {
  if (running.some((call) => call.status === "awaiting_confirmation")) return "waiting";
  if (running.length > 0) return "live";
  return connected ? "plugged" : "open";
}

/** Document search is a tool call too, but shows as documents. */
export function readsDocuments(toolName: string): boolean {
  return toolName.includes("knowledge");
}

function readable(name: string): string {
  return name.replaceAll("_", " ");
}

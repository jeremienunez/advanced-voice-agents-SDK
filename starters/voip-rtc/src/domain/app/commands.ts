import type { AgentBankItem } from "../builder/types.js";
import type { AppMode } from "./mode.js";
import type { StudioNavItem } from "./studio.js";

export type StudioCommand =
  | { kind: "open"; id: string; label: string; hint: string; mode: AppMode }
  | { kind: "call"; id: string; label: string; hint: string; agent: AgentBankItem }
  | { kind: "resume"; id: string; label: string; hint: string; agent: AgentBankItem }
  | { kind: "create" | "theme"; id: string; label: string; hint: string };

export function buildCommands(input: {
  agents: AgentBankItem[];
  canBuild: boolean;
  navItems: StudioNavItem[];
}): StudioCommand[] {
  const commands: StudioCommand[] = [];
  for (const agent of input.agents) {
    if (agent.canRunRtc) {
      commands.push({
        kind: "call",
        id: `call-${agent.draftId}`,
        label: `Call ${agent.publicAgentName}`,
        hint: agent.intent,
        agent,
      });
    } else if (input.canBuild) {
      commands.push({
        kind: "resume",
        id: `resume-${agent.draftId}`,
        label: `Resume ${agent.publicAgentName}`,
        hint: agent.intent,
        agent,
      });
    }
  }
  for (const item of input.navItems) {
    commands.push({
      kind: "open",
      id: `open-${item.mode}`,
      label: `Open ${item.label}`,
      hint: item.description,
      mode: item.mode,
    });
  }
  if (input.canBuild) {
    commands.push({
      kind: "create",
      id: "create",
      label: "New agent",
      hint: "Start an empty build",
    });
  }
  commands.push({
    kind: "theme",
    id: "theme",
    label: "Switch theme",
    hint: "Light or dark",
  });
  return commands;
}

/** Every typed word must appear somewhere; label hits come first. */
export function searchCommands(
  commands: StudioCommand[],
  query: string,
): StudioCommand[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return commands;
  return commands
    .map((command, index) => {
      const label = fold(command.label);
      const text = `${label} ${fold(command.hint)}`;
      if (!words.every((word) => text.includes(word))) return null;
      return { command, index, inLabel: words.every((word) => label.includes(word)) };
    })
    .filter((match) => match !== null)
    .sort((a, b) => Number(b.inLabel) - Number(a.inLabel) || a.index - b.index)
    .map((match) => match.command);
}

function fold(value: string): string {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

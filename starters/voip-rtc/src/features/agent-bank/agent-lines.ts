import type { AgentBankItem } from "../../domain/builder/types.js";
import type { BoardLine } from "../../domain/shared/board-line.js";
import { knowledgeLabel } from "./agent-bank-view-model.js";

/** What this agent was built with, before any call. */
export function agentLines(agent: AgentBankItem): BoardLine[] {
  const documents = agent.knowledge?.documentCount ?? 0;
  const applied = agent.database?.status === "applied";
  return [
    {
      id: "documents",
      label: "Documents",
      cord: "documents",
      detail: knowledgeLabel(agent),
      state: documents > 0 ? "plugged" : "open",
    },
    {
      id: "tools",
      label: "Tools",
      cord: "tools",
      detail: `${agent.selectedTools.length} selected`,
      state: agent.selectedTools.length > 0 ? "plugged" : "open",
    },
    {
      id: "memory",
      label: "Memory",
      cord: "memory",
      detail: applied ? "Database created" : "No database",
      state: applied ? "plugged" : "open",
    },
  ];
}

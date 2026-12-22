import type { AgentBankItem } from "../../domain/builder/types.js";
import type { Connection } from "../../domain/shared/connection.js";
import { knowledgeLabel } from "./agent-bank-view-model.js";

/** What this agent was built with, before any call. */
export function agentConnections(agent: AgentBankItem): Connection[] {
  const documents = agent.knowledge?.documentCount ?? 0;
  const applied = agent.database?.status === "applied";
  return [
    {
      id: "documents",
      label: "Documents",
      track: "documents",
      detail: knowledgeLabel(agent),
      state: documents > 0 ? "plugged" : "open",
    },
    {
      id: "tools",
      label: "Tools",
      track: "tools",
      detail: `${agent.selectedTools.length} selected`,
      state: agent.selectedTools.length > 0 ? "plugged" : "open",
    },
    {
      id: "memory",
      label: "Memory",
      track: "memory",
      detail: applied ? "Database created" : "No database",
      state: applied ? "plugged" : "open",
    },
  ];
}

import { useState } from "react";
import { HologramBust } from "../../components/hologram/HologramBust.js";
import { Button } from "../../components/ui/Button.js";
import { Disclosure } from "../../components/ui/Disclosure.js";
import { Facts, type Fact } from "../../components/ui/Facts.js";
import type { AgentBankItem } from "../../domain/builder/types.js";
import { formatDateTime } from "../../domain/shared/formatters.js";
import { knowledgeLabel, readinessLabel } from "./agent-bank-view-model.js";

export function AgentSheet({
  agent,
  busy,
  canBuild,
  onCall,
  onResume,
  onRollback,
}: {
  agent: AgentBankItem;
  busy: boolean;
  canBuild: boolean;
  onCall: (agent: AgentBankItem) => Promise<void>;
  onResume: (agent: AgentBankItem) => Promise<void>;
  onRollback: (agent: AgentBankItem) => Promise<void>;
}) {
  /* on a phone the list below matters more than the details */
  const [detailsOpen] = useState(() => window.matchMedia("(min-width: 620px)").matches);

  return (
    <aside className="agentSheet" aria-label={agent.publicAgentName}>
      <div className="agentSheetStage">
        <HologramBust presence={presenceOf(agent)} seed={4005} />
        <div className="agentSheetTitle">
          <h2>{agent.publicAgentName}</h2>
          <p>{readinessLabel(agent)}</p>
        </div>
      </div>

      <div className="agentSheetActions">
        {agent.canRunRtc ? (
          <Button
            disabled={busy}
            icon="call"
            onClick={() => void onCall(agent)}
            variant="primary"
          >
            Call
          </Button>
        ) : null}
        {canBuild ? (
          <Button
            disabled={busy}
            onClick={() => void onResume(agent)}
            variant={agent.canRunRtc ? "default" : "primary"}
          >
            {agent.canRunRtc ? "Edit" : "Resume build"}
          </Button>
        ) : null}
      </div>

      <p className="agentSheetIntent">{agent.intent || "No purpose recorded."}</p>
      <Disclosure open={detailsOpen} title="Details">
        <Facts items={factsOf(agent)} />
      </Disclosure>

      {canBuild && agent.evolution?.rollbackAvailable ? (
        <Button
          disabled={busy}
          onClick={() => void onRollback(agent)}
          variant="ghost"
        >
          Go back to version {Math.max(agent.evolution.version - 1, 1)}
        </Button>
      ) : null}
    </aside>
  );
}

/* Embodiment mirrors status: a ready agent stands fully formed, a draft
   hangs half-materialized. */
function presenceOf(agent: AgentBankItem): number {
  if (agent.canRunRtc) return 1;
  return agent.kind === "compiled" ? 0.78 : 0.45;
}

function factsOf(agent: AgentBankItem): Fact[] {
  const learning = agent.evolution?.lastLearningRun;
  return [
    {
      label: "Knowledge",
      value: knowledgeLabel(agent),
      detail: agent.knowledge?.strategy
        ? `${sentence(agent.knowledge.strategy)} search`
        : undefined,
    },
    {
      label: "Tools",
      value: agent.selectedTools
        .map(sentence)
        .join(", ") || "None",
    },
    {
      label: "Database",
      value: agent.database?.status === "applied" ? "Created" : agent.database ? "Planned" : "Not created",
      detail: agent.database?.schemaName,
    },
    {
      label: "Learning",
      value: learning ? sentence(learning.status) : "No run yet",
      detail: learning ? formatDateTime(learning.at) : undefined,
    },
    {
      label: "Version",
      value: agent.evolution?.version ?? (agent.kind === "compiled" ? 1 : "Draft"),
      detail: `${agent.promptChars.toLocaleString()} characters of prompt`,
    },
    { label: "ID", value: <code>{agent.draftId}</code> },
  ];
}

function sentence(value: string): string {
  const words = value.replaceAll("_", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

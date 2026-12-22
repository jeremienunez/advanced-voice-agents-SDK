import { StatusTag } from "../../components/ui/StatusTag.js";
import type { AgentBankItem } from "../../domain/builder/types.js";
import { formatDateTime } from "../../domain/shared/formatters.js";
import {
  knowledgeLabel,
  readinessLabel,
  readinessTone,
} from "./agent-bank-view-model.js";

export function AgentRow({
  agent,
  onSelect,
  selected,
}: {
  agent: AgentBankItem;
  onSelect: (draftId: string) => void;
  selected: boolean;
}) {
  return (
    <li>
      <button
        aria-pressed={selected}
        className="agentRow"
        onClick={() => onSelect(agent.draftId)}
        type="button"
      >
        <span className="agentRowName">
          <strong>{agent.publicAgentName}</strong>
          {agent.active ? <em>Loaded</em> : null}
        </span>
        <StatusTag tone={readinessTone(agent)}>{readinessLabel(agent)}</StatusTag>
        <i aria-hidden="true" className="rowJack" />
        <span className="agentRowIntent">{agent.intent || "No purpose recorded."}</span>
        <span className="agentRowMeta">
          {knowledgeLabel(agent) === "None" ? "No documents" : knowledgeLabel(agent)}
          {", "}
          {agent.selectedTools.length} tools
          <time dateTime={agent.updatedAt}>{formatDateTime(agent.updatedAt)}</time>
        </span>
      </button>
    </li>
  );
}

import { memo, useMemo, useRef, useState } from "react";
import { Button } from "../../components/ui/Button.js";
import { EmptyState } from "../../components/ui/EmptyState.js";
import { Icon } from "../../components/ui/Icon.js";
import { Notice } from "../../components/ui/Notice.js";
import { Segmented } from "../../components/ui/Segmented.js";
import type { AgentBankState } from "../../hooks/useAgentBank.js";
import { AgentRow } from "./AgentRow.js";
import { AgentSheet } from "./AgentSheet.js";
import { SelectionCord } from "./SelectionCord.js";
import {
  defaultSelectedAgent,
  filterAgents,
  type AgentStatusFilter,
} from "./agent-bank-view-model.js";

const FILTERS: Array<{ label: string; value: AgentStatusFilter }> = [
  { label: "All", value: "all" },
  { label: "Ready", value: "ready" },
  { label: "Drafts", value: "draft" },
];

/** Home screen: every agent on the left, the selected one on the right. */
export const AgentLibrary = memo(function AgentLibrary({
  bank,
  canBuild,
  onCreateAgent,
  onOpenSetup,
}: {
  bank: AgentBankState;
  canBuild: boolean;
  onCreateAgent: () => void;
  onOpenSetup: () => void;
}) {
  const hostRef = useRef<HTMLElement>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<AgentStatusFilter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const visible = useMemo(
    () => filterAgents(bank.agents, query, filter),
    [bank.agents, filter, query],
  );
  /* derived, never copied into state: a filter change cannot leave the
     sheet on an agent that is no longer listed */
  const selected =
    visible.find((agent) => agent.draftId === selectedId) ??
    defaultSelectedAgent(visible);
  const firstLoad = bank.loading && bank.agents.length === 0;

  return (
    <section aria-busy={bank.loading} className="library" ref={hostRef}>
      <div className="libraryMain">
        <header className="pageHeader">
          <div>
            <h1>Agents</h1>
            <p>Pick an agent to call it, or pick up a draft where you left it.</p>
          </div>
          <div className="pageActions">
            <Button
              aria-label="Refresh the list"
              disabled={bank.loading}
              icon="refresh"
              onClick={() => void bank.loadAgents()}
            />
            {canBuild ? (
              <Button icon="plus" onClick={onCreateAgent} variant="primary">
                New agent
              </Button>
            ) : null}
          </div>
        </header>

        {bank.message ? (
          <Notice
            action={canBuild
              ? <Button onClick={onOpenSetup}>Open setup</Button>
              : undefined}
            tone="error"
          >
            {bank.message}
          </Notice>
        ) : null}
        {bank.notice ? <Notice tone="success">{bank.notice}</Notice> : null}

        <div className="libraryTools">
          <label className="librarySearch">
            <Icon name="search" size={16} />
            <span className="srOnly">Search agents</span>
            <input
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Name, purpose or ID"
              type="search"
              value={query}
            />
          </label>
          <Segmented
            label="Filter agents"
            onValueChange={setFilter}
            options={FILTERS.map((option) => ({
              ...option,
              count: filterAgents(bank.agents, "", option.value).length,
            }))}
            value={filter}
          />
        </div>

        {firstLoad ? (
          <p className="libraryLoading">Loading agents…</p>
        ) : visible.length > 0 ? (
          <ul className="agentList">
            {visible.map((agent) => (
              <AgentRow
                agent={agent}
                key={agent.draftId}
                onSelect={setSelectedId}
                selected={agent.draftId === selected?.draftId}
              />
            ))}
          </ul>
        ) : bank.agents.length > 0 ? (
          <EmptyState title="No match">
            No agent fits this search and filter.
          </EmptyState>
        ) : bank.message ? null : (
          <EmptyState
            action={canBuild ? (
              <Button icon="plus" onClick={onCreateAgent} variant="primary">
                New agent
              </Button>
            ) : undefined}
            title="No agents yet"
          >
            Describe what your agent should do and the builder prepares its
            prompt, knowledge and tools with you.
          </EmptyState>
        )}
      </div>

      {selected ? (
        <AgentSheet
          agent={selected}
          busy={Boolean(bank.busyDraftId)}
          canBuild={canBuild}
          onCall={bank.loadInRtc}
          onResume={bank.resumeDraft}
          onRollback={bank.rollbackAgent}
        />
      ) : null}
      {selected ? <SelectionCord hostRef={hostRef} selectedId={selected.draftId} /> : null}
    </section>
  );
});

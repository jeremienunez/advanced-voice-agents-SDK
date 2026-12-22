import { useCallback, useEffect, useMemo, useState } from "react";
import {
  activateAgentSession,
  fetchAgents,
  fetchDraft,
  rollbackAgentVersion,
} from "../api/builderApi.js";
import type {
  AgentBankItem,
  AgentBankResponse,
  AgentBuildDraft,
  CompiledAgentSummary,
} from "../domain/builder/types.js";

export function useAgentBank({
  apiBase,
  refreshKey,
  onLoadRtc,
  onResumeBuilder,
}: {
  apiBase: string;
  refreshKey: number;
  onLoadRtc: (artifact: CompiledAgentSummary) => void;
  onResumeBuilder: (draft: AgentBuildDraft) => void;
}) {
  const [bank, setBank] = useState<AgentBankResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyDraftId, setBusyDraftId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadAgents = useCallback(async () => {
    setLoading(true);
    setMessage(null);
    try {
      setBank(await fetchAgents(apiBase));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Agent bank failed");
    } finally {
      setLoading(false);
    }
  }, [apiBase]);

  useEffect(() => {
    void loadAgents();
  }, [loadAgents, refreshKey]);

  const loadInRtc = useCallback(async (agent: AgentBankItem) => {
    setBusyDraftId(agent.draftId);
    setMessage(null);
    setNotice(null);
    try {
      const session = await activateAgentSession(apiBase, agent.draftId);
      if (!session.artifact) throw new Error("Selected agent is not compiled");
      onLoadRtc({
        ...session.artifact,
        publicAgentName:
          session.artifact.publicAgentName ??
          session.draft?.identity.publicAgentName ??
          agent.publicAgentName,
      });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not load agent");
    } finally {
      setBusyDraftId(null);
    }
  }, [apiBase, onLoadRtc]);

  const resumeDraft = useCallback(async (agent: AgentBankItem) => {
    setBusyDraftId(agent.draftId);
    setMessage(null);
    setNotice(null);
    try {
      const payload = await fetchDraft(apiBase, agent.draftId);
      onResumeBuilder(payload.draft);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not resume draft");
    } finally {
      setBusyDraftId(null);
    }
  }, [apiBase, onResumeBuilder]);

  const rollbackAgent = useCallback(async (agent: AgentBankItem) => {
    setBusyDraftId(agent.draftId);
    setMessage(null);
    setNotice(null);
    try {
      const result = await rollbackAgentVersion(apiBase, agent.draftId);
      await loadAgents();
      setNotice(result.reason);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not rollback agent");
    } finally {
      setBusyDraftId(null);
    }
  }, [apiBase, loadAgents]);

  /* one identity per change: a live call re-renders the app many times a
     second, and the library must not follow */
  return useMemo(() => ({
    agents: bank?.agents ?? [],
    busyDraftId,
    loadAgents,
    loadInRtc,
    loading,
    message,
    notice,
    resumeDraft,
    rollbackAgent,
  }), [
    bank,
    busyDraftId,
    loadAgents,
    loadInRtc,
    loading,
    message,
    notice,
    resumeDraft,
    rollbackAgent,
  ]);
}

export type AgentBankState = ReturnType<typeof useAgentBank>;

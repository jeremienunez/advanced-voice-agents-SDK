import type { AgentBuildDraft, BuilderIdentity } from "../domain/builder/types.js";
import type { KnowledgeDocument } from "../domain/builder/knowledge.js";
import { demoAgents } from "./demo-agents.js";
import { settleDecision } from "./demo-approvals.js";
import { demoBuilderConfig, demoRuntimeConfig, demoSetup } from "./demo-config.js";
import {
  artifactOf,
  demoDraft,
  draftFromAgent,
  settle,
} from "./demo-draft.js";
import { demoDocument, withDatabase, withKnowledge } from "./demo-plans.js";

interface DemoBody {
  documents?: KnowledgeDocument[];
  draft?: AgentBuildDraft;
  draftId?: string;
  identity?: BuilderIdentity;
  selectedTools?: string[];
}

/** Answers the starter's HTTP routes from memory. */
export function createDemoServer() {
  let agents = demoAgents();
  const drafts = new Map(agents.map((item) => [item.draftId, draftFromAgent(item)]));

  const keep = (draft: AgentBuildDraft) => {
    drafts.set(draft.id, draft);
    const known = agents.find((item) => item.draftId === draft.id);
    const now = new Date().toISOString();
    const item = {
      ...(known ?? { active: false, createdAt: now }),
      canRunRtc: Boolean(draft.compiled),
      database: draft.databasePlan
        ? { schemaName: draft.databasePlan.schemaName, status: draft.databasePlan.status }
        : null,
      draftId: draft.id,
      intent: draft.identity.intent,
      kind: draft.compiled ? "compiled" as const : "draft" as const,
      knowledge: draft.knowledgePlan
        ? {
            documentCount: draft.knowledgePlan.documents.length,
            strategy: draft.knowledgePlan.strategy,
          }
        : null,
      promptChars: draft.promptParts.part1?.length ?? 0,
      publicAgentName: draft.identity.publicAgentName,
      selectedTools: draft.selectedTools,
      status: draft.status,
      updatedAt: now,
    };
    agents = [item, ...agents.filter((other) => other.draftId !== draft.id)];
    return draft;
  };

  const activate = (draftId: string | undefined) => {
    const draft = draftId ? drafts.get(draftId) : undefined;
    if (!draft?.compiled) return { artifact: null, available: agents, draft: null };
    agents = agents.map((item) => ({ ...item, active: item.draftId === draftId }));
    return { activeDraftId: draftId, artifact: draft.compiled, available: agents, draft };
  };

  return (path: string, body: DemoBody): unknown => {
    const current = () => drafts.get(body.draftId ?? "") ?? body.draft!;
    if (path === "/config") return demoRuntimeConfig;
    if (path === "/builder/config") return demoBuilderConfig;
    if (path === "/builder/agents") {
      return { activeDraftId: agents.find((item) => item.active)?.draftId, agents };
    }
    if (path === "/builder/session") {
      return activate(body.draftId ?? agents.find((item) => item.active)?.draftId);
    }
    if (path.startsWith("/builder/runtime/pending-actions/")) return settleDecision(path);
    if (path.startsWith("/builder/drafts/")) {
      return { draft: drafts.get(path.split("/")[3] ?? "") };
    }
    if (path === "/builder/agents/rollback") {
      agents = agents.map((item) => item.draftId === body.draftId && item.evolution
        ? { ...item, evolution: { ...item.evolution, rollbackAvailable: false, version: 3 } }
        : item);
      return { reason: "Back to version 3.", status: "ok" };
    }
    if (path.startsWith("/builder/onboarding/infra/")) {
      const action = path.split("/").at(-1);
      return { infra: { action, ok: true, parsed: { action, driver: "dev-local", files: 4 } } };
    }
    if (path.startsWith("/builder/onboarding")) return demoSetup;
    if (path === "/builder/prompt-plan") {
      return { draft: keep(demoDraft(`draft_${Date.now().toString(36)}`, body.identity!)) };
    }
    if (path === "/builder/prompt-clarifications") return { draft: keep(settle(current())) };
    if (path === "/builder/ingest-document") return { document: demoDocument(0) };
    if (path === "/builder/run-research" || path === "/builder/autonomous-knowledge") {
      const documents = [2, 5].map(demoDocument);
      return {
        documents,
        draft: path.endsWith("autonomous-knowledge")
          ? keep(withKnowledge(settle(current()), documents))
          : undefined,
        research: {
          budget: demoBuilderConfig.defaults.researchBudget,
          cycles: [],
          documents,
          spend: { cycles: 2, estimatedCostUsd: 0.04, estimatedTokens: 6200, queries: 7, sources: 8 },
          status: "completed",
        },
        status: "completed",
      };
    }
    if (path === "/builder/knowledge-plan") {
      return { draft: keep(withKnowledge(current(), body.documents ?? [])) };
    }
    if (path === "/builder/compile-knowledge") return { draft: current(), status: "compiled" };
    if (path === "/builder/database-plan") {
      return { draft: keep(withDatabase(current(), "planned")) };
    }
    if (path === "/builder/apply-database") {
      return { draft: keep(withDatabase(current(), "applied")), status: "applied" };
    }
    if (path === "/builder/compile-agent") {
      const draft = { ...current(), selectedTools: body.selectedTools ?? [], status: "compiled" };
      const artifact = artifactOf(draft);
      return { artifact, draft: keep({ ...draft, compiled: artifact }) };
    }
    return { error: `No demo answer for ${path}` };
  };
}

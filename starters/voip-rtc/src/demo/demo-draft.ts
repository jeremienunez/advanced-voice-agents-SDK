import type {
  AgentBankItem,
  AgentBuildDraft,
  BuilderIdentity,
  CompiledAgentSummary,
} from "../domain/builder/types.js";
import { demoBuilderConfig } from "./demo-config.js";
import { demoDocument, withDatabase, withKnowledge } from "./demo-plans.js";

const lines = (value: string | string[]) =>
  (Array.isArray(value) ? value : value.split("\n")).filter(Boolean);

export function demoDraft(id: string, identity: BuilderIdentity): AgentBuildDraft {
  return {
    id,
    identity,
    promptParts: {
      part1: [
        `You are ${identity.publicAgentName}, a voice agent.`,
        identity.intent,
        ...lines(identity.mustDo).map((rule) => `Always: ${rule}`),
        ...lines(identity.mustNotDo).map((rule) => `Never: ${rule}`),
      ].join("\n\n"),
    },
    promptPlan: {
      assumptions: ["Callers speak on a phone, so answers stay under three sentences."],
      confidence: 0.82,
      doRules: lines(identity.mustDo),
      dontRules: lines(identity.mustNotDo),
      promptPart1: "",
      questions: [
        {
          id: "unsure",
          label: "What should it do when it does not know?",
          reason: "Without an answer, it says so and offers to call back.",
        },
        { id: "language", label: "Which languages should it speak?" },
      ],
      recommendedVoice: {
        provider: "gemini",
        rationale: "Clear at phone quality.",
        tone: "Warm, unhurried",
        voice: "Puck",
      },
    },
    selectedTools: ["search_knowledge", "create_summary"],
    status: "prompt_planned",
    toolRegistry: demoBuilderConfig.toolRegistry,
  };
}

export function draftFromAgent(item: AgentBankItem): AgentBuildDraft {
  const draft = demoDraft(item.draftId, {
    builderFirstName: "Ada",
    builderLastName: "Martin",
    intent: item.intent,
    mustDo: "Answer in short sentences\nSay where an answer comes from",
    mustNotDo: "Invent a price or an address\nAct without the caller's yes",
    publicAgentName: item.publicAgentName,
  });
  if (!item.knowledge) return draft;
  const documents = Array.from(
    { length: item.knowledge.documentCount ?? 1 },
    (_, index) => demoDocument(index),
  );
  const planned = withKnowledge(settle(draft), documents);
  if (!item.database) return planned;
  const applied = withDatabase(planned, "applied");
  return item.canRunRtc
    ? { ...applied, compiled: artifactOf({ ...applied, selectedTools: item.selectedTools }), selectedTools: item.selectedTools }
    : applied;
}

export function settle(draft: AgentBuildDraft): AgentBuildDraft {
  return draft.promptPlan
    ? { ...draft, promptPlan: { ...draft.promptPlan, questions: [] } }
    : draft;
}

export function artifactOf(draft: AgentBuildDraft): CompiledAgentSummary {
  return {
    createdAt: new Date().toISOString(),
    draftId: draft.id,
    knowledge: draft.knowledgePlan
      ? {
          documentCount: draft.knowledgePlan.documents.length,
          status: "compiled",
          strategy: draft.knowledgePlan.strategy,
        }
      : undefined,
    prompt: draft.promptParts.part1 ?? "",
    publicAgentName: draft.identity.publicAgentName,
    selectedTools: draft.selectedTools,
  };
}

import type { AgentBuildDraft } from "./types.js";

export interface BuilderStep {
  title: string;
  purpose: string;
}

export const builderSteps: BuilderStep[] = [
  {
    title: "Purpose",
    purpose: "Who the agent is, what it does, and what it must never do.",
  },
  {
    title: "Behavior",
    purpose: "The builder drafted a behavior from the purpose. Settle what it could not guess.",
  },
  {
    title: "Knowledge",
    purpose: "Give the agent documents, or let it research the subject within a budget.",
  },
  {
    title: "Database",
    purpose: "The agent gets its own isolated Postgres schema. Nothing is created before you ask.",
  },
  {
    title: "Tools",
    purpose: "What the agent may do during a call, beyond talking.",
  },
  {
    title: "Review",
    purpose: "Check the whole agent, then compile it. It can be called right after.",
  },
];

export interface StepOutcome {
  done: boolean;
  label: string;
}

/** One short line under each started step, so the rail reads as a summary. */
export function stepOutcome(
  step: number,
  draft: AgentBuildDraft | null,
  documentCount: number,
  toolCount: number,
): StepOutcome | null {
  if (!draft) return null;
  switch (step) {
    case 0:
      return { done: true, label: draft.identity.publicAgentName };
    case 1: {
      const open = draft.promptPlan?.questions.length ?? 0;
      if (!draft.promptPlan) return null;
      return open > 0
        ? { done: false, label: `${open} to settle` }
        : { done: true, label: "Settled" };
    }
    case 2:
      if (documentCount === 0) return null;
      return {
        done: Boolean(draft.knowledgePlan),
        label: `${documentCount} ${documentCount === 1 ? "document" : "documents"}`,
      };
    case 3:
      if (!draft.databasePlan) return null;
      return draft.databasePlan.status === "applied"
        ? { done: true, label: "Created" }
        : { done: false, label: "Planned" };
    case 4:
      if (draft.databasePlan?.status !== "applied") return null;
      return { done: true, label: `${toolCount} selected` };
    default:
      return draft.compiled ? { done: true, label: "Compiled" } : null;
  }
}

import type { AgentBuildDraft } from "./types.js";

export interface BusyState {
  title: string;
  detail: string;
}

export function getBusyState(busy: string): BusyState {
  switch (busy) {
    case "prompt":
      return {
        title: "Drafting the behavior",
        detail:
          "Looking for open questions, a voice and a first prompt.",
      };
    case "prompt-confirm":
      return {
        title: "Saving your answers",
        detail:
          "They are merged into the prompt.",
      };
    case "documents":
      return {
        title: "Reading the documents",
        detail:
          "Their text is extracted and checked.",
      };
    case "knowledge":
      return {
        title: "Planning the search strategy",
        detail:
          "Choosing how to cut, index and search the documents.",
      };
    case "research":
      return {
        title: "Researching the subject",
        detail:
          "Reading cited sources within the limits you set.",
      };
    case "compile-knowledge":
      return {
        title: "Indexing the documents",
        detail:
          "Embedding each passage and storing it in Postgres.",
      };
    case "database-plan":
      return {
        title: "Planning the database",
        detail:
          "Writing the schema, its indexes and safe access rules.",
      };
    case "database-apply":
      return {
        title: "Creating the database",
        detail:
          "The SQL is checked, then applied in one transaction.",
      };
    case "compile-agent":
      return {
        title: "Compiling the agent",
        detail:
          "Assembling the final prompt, the tools and the voice.",
      };
    default:
      return {
        title: "Working",
        detail: "The builder is processing this step.",
      };
  }
}

export function resolveBuilderStep(
  draft: AgentBuildDraft | null,
  documentCount: number,
): number {
  if (!draft) return 0;
  if (draft.compiled) return 5;
  if (draft.databasePlan?.status === "applied") return 4;
  if (draft.knowledgePlan) return 3;
  if (documentCount > 0) return 2;
  if (draft.promptPlan) return 1;
  return 0;
}

export function resolveUnlockedBuilderStep(
  draft: AgentBuildDraft | null,
  documentCount: number,
): number {
  if (!draft) return 0;
  if (draft.compiled) return 5;
  if (draft.databasePlan?.status === "applied") return 5;
  if (draft.knowledgePlan) return 4;
  if (documentCount > 0) return 3;
  if (draft.promptPlan) return 2;
  return 0;
}

export async function keepLoaderVisible(
  startedAt: number,
  minMs = 750,
): Promise<void> {
  const remaining = minMs - (performance.now() - startedAt);
  if (remaining > 0) {
    await new Promise((resolve) => setTimeout(resolve, remaining));
  }
}

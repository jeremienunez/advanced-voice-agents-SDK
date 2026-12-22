import type { AgentBuildDraft } from "../domain/builder/types.js";
import type { KnowledgeDocument } from "../domain/builder/knowledge.js";

const NAMES = ["Estates and opening hours", "Grape varieties", "Routes by region", "Tasting etiquette", "Seasonal events", "Getting there"];

export function demoDocument(index: number): KnowledgeDocument {
  return {
    id: `doc_${index}`,
    kind: index % 3 === 2 ? "web_research" : "pdf",
    name: NAMES[index % NAMES.length],
    sizeBytes: 48_000 + index * 21_500,
    status: "parsed",
    text: "Sample text for the demo. In the real studio this is what the agent can search during a call.",
  };
}

export function withKnowledge(
  draft: AgentBuildDraft,
  documents: KnowledgeDocument[],
): AgentBuildDraft {
  return {
    ...draft,
    knowledgePlan: {
      alternativeStrategies: ["vector"],
      chunking: { method: "by_heading", overlapTokens: 60, targetTokens: 420 },
      documents,
      indexes: [
        { fields: ["embedding"], id: "hnsw", kind: "HNSW" },
        { fields: ["text"], id: "fts", kind: "full text" },
      ],
      kg: { enabled: false, entityTypes: [], relationTypes: [] },
      reasons: ["Callers use names and vague wishes, so words and meaning are both searched."],
      strategy: "hybrid",
      validationRequired: false,
    },
    status: "knowledge_planned",
  };
}

export function withDatabase(
  draft: AgentBuildDraft,
  status: "planned" | "applied",
): AgentBuildDraft {
  const schemaName = `agent_${draft.id.replace(/^draft_/, "")}`;
  const sql = `CREATE SCHEMA ${schemaName};\n\nCREATE TABLE ${schemaName}.chunks (\n  id uuid PRIMARY KEY,\n  document_id text NOT NULL,\n  text text NOT NULL,\n  embedding vector(1024)\n);\n\nCREATE INDEX ON ${schemaName}.chunks\n  USING hnsw (embedding vector_cosine_ops);`;
  return {
    ...draft,
    databasePlan: {
      databaseProvider: "postgres",
      id: `db_${draft.id}`,
      reasons: [],
      repositories: {
        repositories: [{ id: "chunks", operations: ["search"], table: "chunks" }],
        safetyRules: [],
      },
      risks: [],
      schemaName,
      sqlMigration: sql,
      statements: sql.split(";").filter((part) => part.trim()).map((part, index) => ({
        id: String(index),
        purpose: "",
        riskLevel: "low",
        sql: part,
      })),
      status,
      vectorization: {
        dimensions: 1024,
        embeddingModel: "voyage-4",
        embeddingProvider: "voyage",
        index: { kind: "HNSW", metric: "cosine" },
        metadataFields: [],
        retrievalMode: "hybrid",
        sourceFields: ["text"],
      },
    },
    status: status === "applied" ? "database_applied" : "database_planned",
  };
}

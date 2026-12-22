import type { AgentBankItem } from "../domain/builder/types.js";

const agent = (item: Partial<AgentBankItem>): AgentBankItem => ({
  active: false,
  canRunRtc: true,
  createdAt: "2026-12-02T09:00:00.000Z",
  database: null,
  draftId: "",
  intent: "",
  kind: "compiled",
  knowledge: null,
  promptChars: 0,
  publicAgentName: "",
  selectedTools: [],
  status: "compiled",
  updatedAt: "2026-12-02T09:00:00.000Z",
  ...item,
});

export function demoAgents(): AgentBankItem[] {
  return [
    agent({
      active: true,
      database: { schemaName: "agent_wine_route", status: "applied" },
      draftId: "draft_wine_route",
      evolution: {
        lastLearningRun: {
          at: "2026-12-21T17:42:00.000Z",
          runId: "run_41",
          status: "applied",
        },
        rollbackAvailable: true,
        version: 4,
      },
      intent: "Help callers plan a day on the wine routes: ask what they like, suggest estates and check opening hours.",
      knowledge: { documentCount: 6, status: "compiled", strategy: "hybrid" },
      promptChars: 7420,
      publicAgentName: "Wine Route Concierge",
      selectedTools: ["search_knowledge", "schedule_follow_up", "create_summary"],
      updatedAt: "2026-12-21T17:42:00.000Z",
    }),
    agent({
      database: { schemaName: "agent_home_finder", status: "applied" },
      draftId: "draft_home_finder",
      intent: "Qualify a home purchase, compare listings, and never invent a detail that is missing from the listing.",
      knowledge: { documentCount: 3, status: "compiled", strategy: "vector" },
      promptChars: 6180,
      publicAgentName: "Home Finder",
      selectedTools: ["search_knowledge", "handoff_to_human"],
      updatedAt: "2026-12-19T10:05:00.000Z",
    }),
    agent({
      canRunRtc: false,
      draftId: "draft_clinic_desk",
      intent: "Answer the clinic's phone, sort urgent calls and take messages outside opening hours.",
      kind: "draft",
      knowledge: { documentCount: 2, status: "planned", strategy: "lexical" },
      promptChars: 3010,
      publicAgentName: "Clinic Front Desk",
      selectedTools: ["handoff_to_human"],
      status: "knowledge_planned",
      updatedAt: "2026-12-18T15:20:00.000Z",
    }),
    agent({
      draftId: "draft_order_status",
      intent: "Tell customers where their order is and open a ticket when it is late.",
      promptChars: 4155,
      publicAgentName: "Order Status Line",
      selectedTools: ["emit_structured_note", "create_summary"],
      updatedAt: "2026-12-11T08:30:00.000Z",
    }),
    agent({
      canRunRtc: false,
      draftId: "draft_museum_guide",
      intent: "Guide visitors through the permanent collection, room by room, at their own pace.",
      kind: "draft",
      promptChars: 0,
      publicAgentName: "Museum Guide",
      status: "identity",
      updatedAt: "2026-12-04T13:12:00.000Z",
    }),
  ];
}

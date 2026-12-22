import { Button } from "../../../components/ui/Button.js";
import { Facts } from "../../../components/ui/Facts.js";
import { Notice } from "../../../components/ui/Notice.js";
import type { BuilderState } from "../../../hooks/useBuilderLab.js";

export function ReviewPanel({ builder }: { builder: BuilderState }) {
  const { busy, createdAgent, documents, draft, selectedTools } = builder;
  if (!draft) return null;
  const canCompile = builder.unlockedStep >= 5 && builder.databaseReady;
  const titles = new Map(builder.toolRegistry.map((tool) => [tool.name, tool.title]));

  return (
    <div className="builderForm">
      <Facts
        items={[
          { label: "Agent", value: draft.identity.publicAgentName },
          { label: "Purpose", value: draft.identity.intent },
          {
            label: "Voice",
            value: draft.promptPlan?.recommendedVoice.voice ?? "Default",
            detail: draft.promptPlan?.recommendedVoice.tone,
          },
          {
            label: "Knowledge",
            value: documents.length > 0
              ? documents.map((item) => item.name).join(", ")
              : "None",
          },
          {
            label: "Database",
            value: draft.databasePlan?.schemaName ?? "Not planned",
            detail: draft.databasePlan?.status,
          },
          {
            label: "Tools",
            value: selectedTools.map((name) => titles.get(name) ?? name).join(", ") || "None",
          },
        ]}
      />
      {createdAgent ? (
        <Notice title="The agent is ready" tone="success">
          Opening the call screen.
        </Notice>
      ) : (
        <div className="panelActions">
          <Button
            disabled={!canCompile || Boolean(busy)}
            onClick={() => void builder.compileAgent()}
            variant="primary"
          >
            {busy === "compile-agent" ? "Compiling…" : "Compile the agent"}
          </Button>
        </div>
      )}
    </div>
  );
}

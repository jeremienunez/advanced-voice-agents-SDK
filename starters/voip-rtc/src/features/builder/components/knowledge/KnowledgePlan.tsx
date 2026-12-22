import { Facts } from "../../../../components/ui/Facts.js";
import type { AgentBuildDraft } from "../../../../domain/builder/types.js";

export function KnowledgePlan({
  plan,
}: {
  plan: NonNullable<AgentBuildDraft["knowledgePlan"]>;
}) {
  return (
    <>
      <Facts
        items={[
          {
            label: "Search",
            value: plan.strategy.replaceAll("_", " + "),
            detail: plan.reasons.join(" "),
          },
          {
            label: "Passages",
            value: `${plan.chunking.targetTokens} tokens, ${plan.chunking.overlapTokens} shared with the next`,
            detail: plan.chunking.method.replaceAll("_", " "),
          },
          {
            label: "Indexes",
            value: plan.indexes.map((index) => index.kind).join(", ") || "None",
          },
          {
            label: "Relations",
            value: plan.kg.enabled ? plan.kg.entityTypes.join(", ") : "Not needed",
          },
        ]}
      />
      {plan.warnings?.map((warning) => <p key={warning}>{warning}</p>)}
    </>
  );
}

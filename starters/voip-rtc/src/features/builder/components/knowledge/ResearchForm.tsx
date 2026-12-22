import { Button } from "../../../../components/ui/Button.js";
import { Disclosure } from "../../../../components/ui/Disclosure.js";
import { NumberField } from "../../../../components/ui/NumberField.js";
import { Notice } from "../../../../components/ui/Notice.js";
import type { KnowledgeResearchBudget } from "../../../../domain/builder/knowledge.js";
import { formatUsd } from "../../../../domain/shared/formatters.js";
import type { BuilderState } from "../../../../hooks/useBuilderLab.js";

const BUDGET_FIELDS: Array<{
  key: keyof KnowledgeResearchBudget;
  label: string;
  max: number;
  min: number;
  step?: number;
}> = [
  { key: "maxEstimatedCostUsd", label: "Spend, in USD", min: 0.01, max: 50, step: 0.01 },
  { key: "maxSources", label: "Sources", min: 1, max: 200 },
  { key: "maxCycles", label: "Rounds", min: 1, max: 12 },
  { key: "maxQueriesPerCycle", label: "Searches per round", min: 1, max: 32 },
  { key: "maxEstimatedTokens", label: "Tokens", min: 2000, max: 250_000, step: 1000 },
];

export function ResearchForm({ builder }: { builder: BuilderState }) {
  const { busy, researchBudget: budget, researchReport: report } = builder;
  const disabled = !builder.canRunResearch || Boolean(busy);

  return (
    <section className="panelSection">
      <h2>Web research</h2>
      <p>
        The builder reads up to {budget.maxSources} sources and spends at
        most {formatUsd(budget.maxEstimatedCostUsd)}, then writes documents
        with their citations.
      </p>
      {builder.researchBlocked && builder.draft?.promptPlan ? (
        <Notice title="Research is not available" tone="warning">
          Add a DeepSeek or Qwen key in Setup, or upload documents instead.
        </Notice>
      ) : null}
      <Disclosure title="Change the limits">
        <div className="fieldGrid">
          {BUDGET_FIELDS.map(({ key, ...field }) => (
            <NumberField
              {...field}
              key={key}
              name={key}
              onValueChange={(value) => builder.updateResearchBudget(key, value)}
              value={budget[key]}
            />
          ))}
        </div>
      </Disclosure>
      <div className="panelActions">
        <Button disabled={disabled} onClick={() => void builder.runResearch()}>
          Research only
        </Button>
        <Button disabled={disabled} onClick={() => void builder.buildKnowledgeEagerly()}>
          Research and plan the rest
        </Button>
      </div>
      {report ? (
        <Notice title={`Research ${report.status}`} tone="success">
          {report.spend.sources} sources in {report.spend.cycles} rounds,{" "}
          {formatUsd(report.spend.estimatedCostUsd)} spent.
          {report.stopReason ? ` Stopped: ${report.stopReason}.` : ""}
        </Notice>
      ) : null}
    </section>
  );
}

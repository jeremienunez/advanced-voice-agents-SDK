import { Button } from "../../../components/ui/Button.js";
import { Disclosure } from "../../../components/ui/Disclosure.js";
import { Facts } from "../../../components/ui/Facts.js";
import { Notice } from "../../../components/ui/Notice.js";
import type { BuilderState } from "../../../hooks/useBuilderLab.js";
import { InfraPlan } from "./database/InfraPlan.js";

export function DatabasePanel({ builder }: { builder: BuilderState }) {
  const { busy, draft } = builder;
  const plan = draft?.databasePlan;
  const applied = plan?.status === "applied";

  return (
    <div className="builderForm">
      {builder.databaseBlocked ? (
        <Notice title="No database to create it in" tone="warning">
          Start the local one with <code>pnpm db:start</code>, or set
          DATABASE_URL in Setup.
        </Notice>
      ) : null}
      {plan?.validationErrors?.map((error) => (
        <Notice key={error} tone="error">{error}</Notice>
      ))}

      {plan ? (
        <section className="panelSection">
          <h2>{applied ? "Created" : "Ready to create"}</h2>
          <Facts
            items={[
              { label: "Schema", value: <code>{plan.schemaName}</code> },
              {
                label: "Tables",
                value: plan.repositories.repositories
                  .map((repository) => repository.table)
                  .join(", "),
              },
              {
                label: "Vectors",
                value: `${plan.vectorization.dimensions} dimensions, ${plan.vectorization.index.kind} ${plan.vectorization.index.metric}`,
                detail: plan.vectorization.embeddingModel,
              },
              { label: "Search", value: plan.vectorization.retrievalMode },
            ]}
          />
          <Disclosure
            aside={`${plan.statements.length} statements`}
            title="SQL that will run"
          >
            <pre className="codeBlock">{plan.sqlMigration}</pre>
          </Disclosure>
          {draft?.infraPlan ? <InfraPlan plan={draft.infraPlan} /> : null}
        </section>
      ) : null}

      <div className="panelActions">
        <Button
          disabled={!builder.canPlanDatabase || Boolean(busy)}
          onClick={() => void builder.planDatabase()}
          variant={plan ? "default" : "primary"}
        >
          {plan ? "Plan again" : "Plan the database"}
        </Button>
        {plan && !applied ? (
          <Button
            disabled={!builder.canApplyDatabase || Boolean(busy)}
            onClick={() => void builder.applyDatabase()}
            variant="primary"
          >
            Create the database
          </Button>
        ) : null}
      </div>
    </div>
  );
}

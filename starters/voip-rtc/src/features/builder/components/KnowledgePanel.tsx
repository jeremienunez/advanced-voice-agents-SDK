import { Button } from "../../../components/ui/Button.js";
import { Notice } from "../../../components/ui/Notice.js";
import type { BuilderState } from "../../../hooks/useBuilderLab.js";
import { DocumentDrop } from "./knowledge/DocumentDrop.js";
import { DocumentList } from "./knowledge/DocumentList.js";
import { KnowledgePlan } from "./knowledge/KnowledgePlan.js";
import { ResearchForm } from "./knowledge/ResearchForm.js";

export function KnowledgePanel({
  apiBase,
  builder,
}: {
  apiBase: string;
  builder: BuilderState;
}) {
  const { busy, documents, draft } = builder;
  const plan = draft?.knowledgePlan;

  return (
    <div className="builderForm">
      <section className="panelSection">
        <h2>Documents</h2>
        <DocumentDrop busy={Boolean(busy)} onUpload={builder.handleDocumentUpload} />
        <DocumentList apiBase={apiBase} documents={documents} draftId={draft?.id} />
      </section>

      <ResearchForm builder={builder} />

      <section className="panelSection">
        <h2>Search strategy</h2>
        {plan ? <KnowledgePlan plan={plan} /> : (
          <p>
            Once there are documents, the builder decides how to cut and index
            them so the agent finds the right passage during a call.
          </p>
        )}
        {builder.knowledgeBlocked ? (
          <Notice title="No knowledge store" tone="warning">
            Add DATABASE_URL and VOYAGE_API_KEY in Setup to index documents.
          </Notice>
        ) : plan && !builder.databaseReady ? (
          <Notice>
            Create the database in the next step, then come back to index.
          </Notice>
        ) : null}
        <div className="panelActions">
          <Button
            disabled={!builder.canPlanKnowledge || Boolean(busy)}
            onClick={() => void builder.planKnowledge()}
            variant={plan ? "default" : "primary"}
          >
            {plan ? "Plan again" : "Plan the strategy"}
          </Button>
          {plan ? (
            <Button
              disabled={!builder.databaseReady || builder.knowledgeBlocked || Boolean(busy)}
              onClick={() => void builder.compileKnowledge()}
              variant="primary"
            >
              Index the documents
            </Button>
          ) : null}
        </div>
      </section>
    </div>
  );
}

import { Disclosure } from "../../../components/ui/Disclosure.js";
import { diagnoseBuilderTrajectory } from "../../../domain/builder/agent-rx.js";
import type { BuilderState } from "../../../hooks/useBuilderLab.js";
import { AgentRxPanel } from "./diagnostics/AgentRxPanel.js";

/** What the builder has verified and written so far, under every step. */
export function BuilderChecks({ builder }: { builder: BuilderState }) {
  const report = diagnoseBuilderTrajectory({
    databaseReady: builder.databaseReady,
    documents: builder.documents,
    draft: builder.draft,
    knowledgeBlocked: builder.knowledgeBlocked,
    researchBlocked: builder.researchBlocked,
    researchReport: builder.researchReport,
  });

  return (
    <aside aria-label="Build checks" className="builderChecks">
      <Disclosure
        aside={report.violations.length === 0
          ? "No issue"
          : `${report.violations.length} to look at`}
        open={report.violations.length > 0}
        title="Build checks"
      >
        <AgentRxPanel report={report} />
      </Disclosure>
      <Disclosure title="Prompt so far">
        <pre className="codeBlock">{builder.previewPrompt}</pre>
      </Disclosure>
    </aside>
  );
}

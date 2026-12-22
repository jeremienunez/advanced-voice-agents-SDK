import { useEffect } from "react";
import { HologramBust } from "../../../components/hologram/HologramBust.js";
import { getSceneEngine } from "../../../components/scene/scene-engine.js";
import { Disclosure } from "../../../components/ui/Disclosure.js";
import { diagnoseBuilderTrajectory } from "../../../domain/builder/agent-rx.js";
import type { BuilderState } from "../../../hooks/useBuilderLab.js";
import { AgentRxPanel } from "./diagnostics/AgentRxPanel.js";

const LAST_STEP = 5;

/** The agent taking shape: each finished step assembles the figure more. */
export function BuilderInspector({ builder }: { builder: BuilderState }) {
  const progress = Math.min(builder.unlockedStep, LAST_STEP) / LAST_STEP;
  const name = builder.draft?.identity.publicAgentName ||
    builder.form.publicAgentName.trim();

  useEffect(() => {
    getSceneEngine().setDeckIntensity(progress);
    return () => getSceneEngine().setDeckIntensity(0);
  }, [progress]);

  const report = diagnoseBuilderTrajectory({
    databaseReady: builder.databaseReady,
    documents: builder.documents,
    draft: builder.draft,
    knowledgeBlocked: builder.knowledgeBlocked,
    researchBlocked: builder.researchBlocked,
    researchReport: builder.researchReport,
  });

  return (
    <aside aria-label="Agent preview" className="builderInspector">
      <div className="inspectorStage">
        <HologramBust
          presence={builder.createdAgent ? 1 : 0.16 + progress * 0.7}
          seed={3003}
        />
        <p>{name || "Unnamed agent"}</p>
      </div>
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

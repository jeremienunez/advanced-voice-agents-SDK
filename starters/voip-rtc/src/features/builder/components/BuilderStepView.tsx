import type { BuilderState } from "../../../hooks/useBuilderLab.js";
import { DatabasePanel } from "./DatabasePanel.js";
import { IdentityIntentPanel } from "./IdentityIntentPanel.js";
import { KnowledgePanel } from "./KnowledgePanel.js";
import { PromptPlanPanel } from "./PromptPlanPanel.js";
import { ReviewPanel } from "./ReviewPanel.js";
import { ToolRegistryPanel } from "./ToolRegistryPanel.js";

export function BuilderStepView({
  apiBase,
  builder,
  step,
}: {
  apiBase: string;
  builder: BuilderState;
  step: number;
}) {
  switch (step) {
    case 0:
      return <IdentityIntentPanel builder={builder} />;
    case 1:
      return <PromptPlanPanel builder={builder} />;
    case 2:
      return <KnowledgePanel apiBase={apiBase} builder={builder} />;
    case 3:
      return <DatabasePanel builder={builder} />;
    case 4:
      return <ToolRegistryPanel builder={builder} />;
    default:
      return <ReviewPanel builder={builder} />;
  }
}

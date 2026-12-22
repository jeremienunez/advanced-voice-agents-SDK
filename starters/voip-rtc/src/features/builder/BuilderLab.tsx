import { memo, useCallback, useEffect, useState } from "react";
import { Button } from "../../components/ui/Button.js";
import { Notice } from "../../components/ui/Notice.js";
import { WorkStrip } from "../../components/ui/WorkStrip.js";
import { builderSteps, stepOutcome } from "../../domain/builder/steps.js";
import type {
  AgentBuildDraft,
  CompiledAgentSummary,
} from "../../domain/builder/types.js";
import { useBuilderLab } from "../../hooks/useBuilderLab.js";
import { BuilderBoard } from "./components/BuilderBoard.js";
import { BuilderChecks } from "./components/BuilderChecks.js";
import { BuilderStepView } from "./components/BuilderStepView.js";

export const BuilderLab = memo(function BuilderLab({
  apiBase,
  onCompiled,
  onOpenSetup,
  onRestoredDraftConsumed,
  restoredDraft,
}: {
  apiBase: string;
  onCompiled: (artifact: CompiledAgentSummary) => void;
  onOpenSetup: () => void;
  onRestoredDraftConsumed: () => void;
  restoredDraft: AgentBuildDraft | null;
}) {
  const builder = useBuilderLab({
    apiBase,
    onCompiled,
    onRestoredDraftConsumed,
    restoredDraft,
  });
  const [step, setStep] = useState(0);

  /* the server decides how far a draft went; never pull the user back */
  useEffect(() => {
    setStep((current) => Math.max(current, builder.activeStep));
  }, [builder.activeStep]);

  const busy = Boolean(builder.busy);
  const openQuestions = Boolean(builder.draft?.promptPlan?.questions.length);
  const goTo = useCallback(async (target: number) => {
    if (busy || target === step) return;
    if (target < 0 || target > builder.unlockedStep) return;
    if (target > 1 && openQuestions && !(await builder.confirmPromptPlan())) return;
    setStep(target);
  }, [builder, busy, openQuestions, step]);

  const current = builderSteps[step];
  const outcomes = builderSteps.map((_, index) => stepOutcome(
    index,
    builder.draft,
    builder.documents.length,
    builder.selectedTools.length,
  ));

  return (
    <section aria-busy={busy} className="builder">
      <BuilderBoard
        created={Boolean(builder.createdAgent)}
        current={step}
        name={builder.draft?.identity.publicAgentName || builder.form.publicAgentName.trim()}
        onSelect={(target) => void goTo(target)}
        outcomes={outcomes}
        unlocked={builder.unlockedStep}
      />

      <div className="builderMain">
        <header className="pageHeader">
          <div>
            <h1>{current.title}</h1>
            <p>{current.purpose}</p>
          </div>
        </header>

        {builder.configError ? (
          <Notice
            action={<Button onClick={onOpenSetup}>Open setup</Button>}
            title="The builder server does not answer"
            tone="error"
          >
            {builder.configError}
          </Notice>
        ) : null}
        {builder.message ? <Notice tone="warning">{builder.message}</Notice> : null}
        {builder.busyState ? (
          <WorkStrip
            detail={builder.busyState.detail}
            title={builder.busyState.title}
          />
        ) : null}

        <BuilderStepView apiBase={apiBase} builder={builder} step={step} />

        <footer className="builderFooter">
          {step > 0 ? (
            <Button disabled={busy} onClick={() => void goTo(step - 1)} variant="ghost">
              Back
            </Button>
          ) : null}
          {step < builder.unlockedStep ? (
            <Button
              disabled={busy}
              onClick={() => void goTo(step + 1)}
              variant={outcomes[step]?.done ? "primary" : "default"}
            >
              Continue to {builderSteps[step + 1].title.toLowerCase()}
            </Button>
          ) : null}
        </footer>
        <BuilderChecks builder={builder} />
      </div>
    </section>
  );
});

import { Button } from "../../../components/ui/Button.js";
import { Facts } from "../../../components/ui/Facts.js";
import { MotionForm } from "../../../components/ui/MotionForm.js";
import { TextareaField } from "../../../components/ui/TextareaField.js";
import type { BuilderState } from "../../../hooks/useBuilderLab.js";

export function PromptPlanPanel({ builder }: { builder: BuilderState }) {
  const plan = builder.draft?.promptPlan;
  if (!plan) return null;
  const { recommendedVoice: voice } = plan;

  return (
    <div className="builderForm">
      {plan.questions.length > 0 ? (
        <MotionForm className="panelSection" onSubmit={() => void builder.confirmPromptPlan()}>
          <h2>Questions for you</h2>
          <p>Leave one empty to accept what the builder assumed.</p>
          {plan.questions.map((question) => (
            <TextareaField
              hint={question.reason}
              key={question.id}
              label={question.label}
              name={question.id}
              onValueChange={(value) => builder.updatePromptAnswer(question.id, value)}
              rows={2}
              value={builder.promptAnswers[question.id] ?? ""}
            />
          ))}
          <div className="panelActions">
            <Button
              disabled={Boolean(builder.busy)}
              type="submit"
              variant="primary"
            >
              Save the answers
            </Button>
          </div>
        </MotionForm>
      ) : null}

      <section className="panelSection">
        <h2>Voice</h2>
        <Facts
          items={[
            { label: "Voice", value: voice.voice, detail: voice.provider },
            { label: "Tone", value: voice.tone, detail: voice.rationale },
            ...(plan.confidence === undefined ? [] : [{
              label: "Confidence",
              value: `${Math.round(plan.confidence * 100)}%`,
            }]),
          ]}
        />
      </section>

      <div className="ruleColumns">
        <RuleList items={plan.doRules} title="Always" />
        <RuleList items={plan.dontRules} title="Never" />
        <RuleList items={plan.assumptions} title="Assumed" />
      </div>
    </div>
  );
}

function RuleList({ items, title }: { items: string[]; title: string }) {
  if (items.length === 0) return null;
  return (
    <section>
      <h2>{title}</h2>
      <ul>
        {items.map((item) => <li key={item}>{item}</li>)}
      </ul>
    </section>
  );
}

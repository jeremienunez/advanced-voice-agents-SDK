import { Icon } from "../../../components/ui/Icon.js";
import { builderSteps, type StepOutcome } from "../../../domain/builder/steps.js";

export function BuilderStepRail({
  current,
  onSelect,
  outcomes,
  unlocked,
}: {
  current: number;
  onSelect: (step: number) => void;
  outcomes: Array<StepOutcome | null>;
  unlocked: number;
}) {
  return (
    <ol aria-label="Build steps" className="builderRail">
      {builderSteps.map((step, index) => {
        const outcome = outcomes[index];
        const done = Boolean(outcome?.done);
        return (
          <li key={step.title}>
            <button
              aria-current={index === current ? "step" : undefined}
              disabled={index > unlocked}
              onClick={() => onSelect(index)}
              type="button"
            >
              <span className={done ? "stepMark done" : "stepMark"}>
                {done ? <Icon name="check" size={14} /> : index + 1}
              </span>
              <span className="stepText">
                {step.title}
                {outcome ? <small>{outcome.label}</small> : null}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

import { HologramBust } from "../../../components/hologram/HologramBust.js";
import { Switchboard } from "../../../components/switchboard/Switchboard.js";
import { Button } from "../../../components/ui/Button.js";
import type { StepOutcome } from "../../../domain/builder/steps.js";
import { builderLines, REVIEW_STEP } from "../../../domain/builder/wiring.js";

/** The build as wiring: each finished step plugs one cord into the agent,
    and the figure gathers a little more. */
export function BuilderBoard({
  created,
  current,
  name,
  onSelect,
  outcomes,
  unlocked,
}: {
  created: boolean;
  current: number;
  name: string;
  onSelect: (step: number) => void;
  outcomes: Array<StepOutcome | null>;
  unlocked: number;
}) {
  const lines = builderLines(outcomes, current, unlocked);
  const connected = lines.filter((line) => line.state === "plugged").length;
  const complete = connected === lines.length;

  return (
    <div className="builderBoard">
      <header>
        <h2>{name || "New agent"}</h2>
        <p>
          {created || outcomes[REVIEW_STEP]?.done
            ? "Compiled"
            : `${connected} of ${lines.length} connected`}
        </p>
      </header>
      <div className="builderBoardLines">
        <Switchboard
          label="Build steps"
          lines={lines}
          onSelect={(id) => onSelect(Number(id))}
        >
          <HologramBust
            presence={created ? 1 : 0.2 + (connected / lines.length) * 0.75}
            seed={3003}
          />
        </Switchboard>
      </div>
      <Button
        aria-current={current === REVIEW_STEP ? "step" : undefined}
        className={complete ? "reviewStep ready" : "reviewStep"}
        disabled={unlocked < REVIEW_STEP}
        onClick={() => onSelect(REVIEW_STEP)}
      >
        Review and compile
      </Button>
    </div>
  );
}

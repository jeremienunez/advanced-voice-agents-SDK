import { HologramBust } from "../../../components/hologram/HologramBust.js";
import { AgentWindow } from "../../../components/connections/AgentWindow.js";
import { ConnectionList } from "../../../components/connections/ConnectionList.js";
import { Button } from "../../../components/ui/Button.js";
import type { StepOutcome } from "../../../domain/builder/steps.js";
import { stepConnections, REVIEW_STEP } from "../../../domain/builder/step-connections.js";

/** The build, step by step: each finished step fills its row and the figure
    gathers a little more. */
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
  const connections = stepConnections(outcomes, current, unlocked);
  const connected = connections.filter((item) => item.state === "plugged").length;
  const complete = connected === connections.length;

  return (
    <div className="builderBoard">
      <header>
        <h2>{name || "New agent"}</h2>
        <p>
          {created || outcomes[REVIEW_STEP]?.done
            ? "Compiled"
            : `${connected} of ${connections.length} connected`}
        </p>
      </header>
      <div className="builderWindow">
        <AgentWindow>
          <HologramBust
            presence={created ? 1 : 0.2 + (connected / connections.length) * 0.75}
            seed={3003}
          />
        </AgentWindow>
      </div>
      <ConnectionList
        connections={connections}
        label="Build steps"
        onSelect={(id) => onSelect(Number(id))}
      />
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

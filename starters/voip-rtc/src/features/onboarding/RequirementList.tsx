import { Button } from "../../components/ui/Button.js";
import { StatusTag } from "../../components/ui/StatusTag.js";
import type { OnboardingRequirement } from "../../domain/onboarding/types.js";

export function RequirementList({
  requirements,
}: {
  requirements: OnboardingRequirement[];
}) {
  return (
    <ul className="requirementList">
      {requirements.map((item) => (
        <li key={item.id}>
          <div>
            <strong>{item.label}</strong>
            <p>{item.message}</p>
          </div>
          <StatusTag tone={toneOf(item)}>
            {item.satisfied
              ? "Set"
              : item.severity === "required" ? "Missing" : "Optional"}
          </StatusTag>
          {item.satisfied ? null : (
            <Button onClick={() => focusField(item.candidateKeys[0])}>
              Add
            </Button>
          )}
        </li>
      ))}
    </ul>
  );
}

function toneOf(item: OnboardingRequirement) {
  if (item.satisfied) return "ready";
  return item.severity === "required" ? "error" : "idle";
}

/** Opens the group holding the key, then puts the cursor in it. */
function focusField(name: string | undefined) {
  const field = name ? document.getElementById(`env-${name}`) : null;
  const group = field?.closest("details");
  if (!field || !group) return;
  group.open = true;
  field.scrollIntoView({ block: "center" });
  field.querySelector<HTMLElement>("input, select")?.focus({ preventScroll: true });
}

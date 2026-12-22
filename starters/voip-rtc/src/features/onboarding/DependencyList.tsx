import { StatusTag } from "../../components/ui/StatusTag.js";
import type { OnboardingDependency } from "../../domain/onboarding/types.js";

export function DependencyList({
  dependencies,
}: {
  dependencies: OnboardingDependency[];
}) {
  return (
    <section className="panelSection">
      <h2>Tools on this machine</h2>
      <ul className="dependencyList">
        {dependencies.map((item) => (
          <li key={item.id}>
            <span>
              {item.status === "ok" ? item.label : (
                <a href={item.docsUrl} rel="noreferrer" target="_blank">
                  {item.label}
                </a>
              )}
            </span>
            <StatusTag tone={toneOf(item)}>{labelOf(item)}</StatusTag>
          </li>
        ))}
      </ul>
    </section>
  );
}

function toneOf(item: OnboardingDependency) {
  if (item.status === "ok") return "ready";
  return item.required ? "error" : "idle";
}

function labelOf(item: OnboardingDependency): string {
  if (item.status === "ok") return "Found";
  return item.required ? "Needed" : "Optional";
}

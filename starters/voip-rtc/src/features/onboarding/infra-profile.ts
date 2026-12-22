import type { OnboardingDependency } from "../../domain/onboarding/types.js";

export type InfraProfile = "dev" | "user" | "custom";

export function profileFor(values: Record<string, string>): InfraProfile {
  const driver = values.BUILDER_INFRA_APPLY_DRIVER || "dev-local";
  const target = values.BUILDER_INFRA_COMPUTE_TARGET || "local";
  if (driver === "dev-local" && target === "local") return "dev";
  if (driver === "k3s-docker" && target === "k3s") return "user";
  return "custom";
}

export function profileValues(
  profile: Exclude<InfraProfile, "custom">,
): Record<string, string> {
  return {
    BUILDER_INFRA_APPLY_DRIVER: profile === "dev" ? "dev-local" : "k3s-docker",
    BUILDER_INFRA_COMPUTE_TARGET: profile === "dev" ? "local" : "k3s",
    VOICE_PUBLIC_HOST: "127.0.0.1",
    VOICE_SERVER_HOST: "127.0.0.1",
    VITE_DEV_HOST: "127.0.0.1",
  };
}

/** Local tools the chosen driver cannot run without. */
export function missingTools(
  driver: string,
  dependencies: OnboardingDependency[],
): OnboardingDependency[] {
  const needed = driver === "k3s-docker"
    ? ["docker-cli", "docker-daemon", "kubectl-cli"]
    : driver === "kubectl"
      ? ["kubectl-cli", "kubernetes-context"]
      : [];
  return dependencies.filter((item) => {
    return needed.includes(item.id) && item.status !== "ok";
  });
}

import { Button } from "../../components/ui/Button.js";
import { Disclosure } from "../../components/ui/Disclosure.js";
import { Notice } from "../../components/ui/Notice.js";
import { Segmented } from "../../components/ui/Segmented.js";
import type { SetupState } from "../../hooks/useSetup.js";
import { missingTools, profileFor, profileValues } from "./infra-profile.js";

export function InfraSection({ setup }: { setup: SetupState }) {
  const { busy, infraResult, state, values } = setup;
  const profile = profileFor(values);
  const driver = values.BUILDER_INFRA_APPLY_DRIVER || "dev-local";
  const missing = missingTools(driver, state?.dependencies ?? []);
  const sandbox = profile === "user";

  return (
    <section className="panelSection">
      <h2>Where agents run</h2>
      <Segmented
        label="Where agents run"
        onValueChange={(next) => {
          if (next === "custom") return;
          setup.setValues((current) => ({ ...current, ...profileValues(next) }));
        }}
        options={[
          { value: "dev", label: "This machine" },
          { value: "user", label: "K3s sandbox" },
          ...(profile === "custom"
            ? [{ value: "custom" as const, label: "Custom" }]
            : []),
        ]}
        value={profile}
      />
      <p>
        {sandbox
          ? "Creates a small Kubernetes cluster in Docker, on this machine only."
          : profile === "dev"
            ? "Writes plan files only. Docker and Kubernetes are left alone."
            : `Uses the ${driver} driver from your settings.`}
      </p>
      {missing.length > 0 ? (
        <Notice tone="warning">
          Install {missing.map((item) => item.label).join(", ")} first.
        </Notice>
      ) : null}
      <div className="panelActions">
        <Button disabled={Boolean(busy)} onClick={() => void setup.runInfra("plan")}>
          {busy === "plan" ? "Planning…" : "Preview"}
        </Button>
        <Button
          disabled={Boolean(busy) || missing.length > 0}
          onClick={() => void setup.runInfra("apply")}
          variant="primary"
        >
          {busy === "apply" ? "Applying…" : sandbox ? "Create sandbox" : "Apply"}
        </Button>
        <Button
          disabled={Boolean(busy)}
          onClick={() => void setup.runInfra("status")}
          variant="ghost"
        >
          Check
        </Button>
      </div>
      {infraResult ? (
        <>
          <Notice tone={infraResult.ok ? "success" : "error"}>
            {infraResult.ok
              ? `The ${infraResult.action} finished.`
              : `The ${infraResult.action} failed.`}
          </Notice>
          <Disclosure open={!infraResult.ok} title="Output">
            <pre className="codeBlock">
              {infraResult.parsed
                ? JSON.stringify(infraResult.parsed, null, 2)
                : [infraResult.stdout, infraResult.stderr].join("\n").trim()}
            </pre>
          </Disclosure>
        </>
      ) : null}
      {sandbox ? (
        <Button
          disabled={Boolean(busy)}
          onClick={() => {
            if (window.confirm("Delete the local K3s sandbox and everything in it?")) {
              void setup.runInfra("destroy");
            }
          }}
          variant="danger"
        >
          {busy === "destroy" ? "Deleting…" : "Delete the sandbox"}
        </Button>
      ) : null}
    </section>
  );
}

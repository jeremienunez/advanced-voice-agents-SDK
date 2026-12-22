import { memo } from "react";
import { Button } from "../../components/ui/Button.js";
import { Disclosure } from "../../components/ui/Disclosure.js";
import { Notice } from "../../components/ui/Notice.js";
import { useSetup } from "../../hooks/useSetup.js";
import { DependencyList } from "./DependencyList.js";
import { EnvField } from "./EnvField.js";
import { InfraSection } from "./InfraSection.js";
import { RequirementList } from "./RequirementList.js";
import { envGroups, initialValues, valuesToSave } from "./setup-view-model.js";

/** What blocks you first, then every setting, on one page. */
export const SetupPage = memo(function SetupPage({ apiBase }: { apiBase: string }) {
  const setup = useSetup(apiBase, initialValues);
  const { busy, state, values } = setup;
  const requirements = state?.env.requirements ?? [];
  const blocking = requirements.filter((item) => {
    return item.severity === "required" && !item.satisfied;
  });
  const missingGroups = new Set(
    requirements.filter((item) => !item.satisfied).map((item) => item.group),
  );

  return (
    <section aria-busy={Boolean(busy)} className="page setup">
      <header className="pageHeader">
        <div>
          <h1>Setup</h1>
          <p>
            {state === null
              ? "Checking this machine."
              : blocking.length === 0
                ? "Everything required is in place."
                : `${blocking.length} ${blocking.length === 1 ? "key is" : "keys are"} still missing before you can build and call an agent.`}
          </p>
        </div>
        <Button
          disabled={Boolean(busy)}
          icon="refresh"
          onClick={() => void setup.refresh()}
        >
          Check again
        </Button>
      </header>

      {setup.error ? <Notice tone="error">{setup.error}</Notice> : null}
      {setup.notice ? <Notice tone="success">{setup.notice}</Notice> : null}

      {state ? (
        <div className="setupLayout">
          <div className="setupMain">
            <section className="panelSection">
              <h2>What the studio needs</h2>
              <RequirementList requirements={requirements} />
            </section>

            <form
              className="panelSection"
              onSubmit={(event) => {
                event.preventDefault();
                void setup.save(valuesToSave(state, values));
              }}
            >
              <h2>Keys and settings</h2>
              <p>
                Stored in <code>{state.env.store.path}</code> on this machine.
                Saved keys are never shown again.
              </p>
              <div>
                {envGroups.map((group) => {
                  const fields = state.env.fields.filter((field) => {
                    return field.group === group.id;
                  });
                  const configured = fields.filter((field) => field.configured);
                  return (
                    <Disclosure
                      aside={`${configured.length} of ${fields.length} set`}
                      key={group.id}
                      open={group.id === "voice" && missingGroups.has("voice")}
                      title={group.label}
                    >
                      <div className="fieldGrid wide">
                        {fields.map((field) => (
                          <EnvField
                            field={field}
                            key={field.name}
                            onChange={(value) => setup.setValues((current) => ({
                              ...current,
                              [field.name]: value,
                            }))}
                            value={values[field.name] ?? ""}
                          />
                        ))}
                      </div>
                    </Disclosure>
                  );
                })}
              </div>
              <div className="setupSave">
                <Button disabled={Boolean(busy)} type="submit" variant="primary">
                  {busy === "save" ? "Saving…" : "Save settings"}
                </Button>
              </div>
            </form>
          </div>

          <aside className="setupAside">
            <InfraSection setup={setup} />
            <DependencyList dependencies={state.dependencies} />
          </aside>
        </div>
      ) : null}
    </section>
  );
});

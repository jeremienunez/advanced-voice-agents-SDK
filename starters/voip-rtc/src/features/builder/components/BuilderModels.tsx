import { Disclosure } from "../../../components/ui/Disclosure.js";
import { SelectField } from "../../../components/ui/SelectField.js";
import { TextField } from "../../../components/ui/TextField.js";
import type {
  BuilderConfig,
  BuilderProviderOption,
  BuilderSystemConfig,
  BuilderSystemModelSelection,
  BuilderSystemRole,
} from "../../../domain/builder/types.js";

const ROLES: Array<{
  label: string;
  providers: keyof BuilderConfig["providers"];
  role: BuilderSystemRole;
}> = [
  { role: "builder.planner", providers: "prompt", label: "Planner" },
  { role: "builder.researcher", providers: "research", label: "Researcher" },
  { role: "builder.verifier", providers: "verification", label: "Verifier" },
];

export function BuilderModels({
  config,
  onSelectionChange,
  value,
}: {
  config: BuilderConfig | null;
  onSelectionChange: (
    role: BuilderSystemRole,
    selection: BuilderSystemModelSelection,
  ) => void;
  value: BuilderSystemConfig;
}) {
  const planner = value.modelSelections["builder.planner"];
  return (
    <Disclosure aside={planner?.model} title="Models that build the agent">
      <div className="fieldGrid wide">
        {ROLES.map(({ label, providers: group, role }) => {
          const providers = config?.providers[group] ?? [];
          const current = selectionFor(role, value, providers);
          return (
            <div className="modelRole" key={role}>
              <SelectField
                label={label}
                name={`${role}-provider`}
                onValueChange={(provider) => {
                  const next = providers.find((item) => item.id === provider);
                  onSelectionChange(role, {
                    provider,
                    model: next?.defaultModel ?? current.model,
                  });
                }}
                options={providerOptions(providers)}
                value={current.provider}
              />
              <TextField
                label={`${label} model`}
                name={`${role}-model`}
                onValueChange={(model) => onSelectionChange(role, { ...current, model })}
                value={current.model}
              />
            </div>
          );
        })}
      </div>
    </Disclosure>
  );
}

function providerOptions(providers: BuilderProviderOption[]) {
  if (providers.length === 0) {
    return [{ value: "", label: "Waiting for the server", disabled: true }];
  }
  return providers.map((provider) => ({
    value: provider.id,
    label: provider.configured ? provider.label : `${provider.label} (no key)`,
    disabled: !provider.configured,
  }));
}

function selectionFor(
  role: BuilderSystemRole,
  value: BuilderSystemConfig,
  providers: BuilderProviderOption[],
): BuilderSystemModelSelection {
  const selected = value.modelSelections[role];
  if (selected) return selected;
  const provider = providers.find((item) => item.configured) ?? providers[0];
  return { provider: provider?.id ?? "", model: provider?.defaultModel ?? "" };
}

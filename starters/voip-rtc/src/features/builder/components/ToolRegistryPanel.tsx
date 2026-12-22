import { Notice } from "../../../components/ui/Notice.js";
import type { ToolBuildContract } from "../../../domain/builder/tooling.js";
import type { BuilderState } from "../../../hooks/useBuilderLab.js";

const EFFECTS: Record<ToolBuildContract["sideEffect"], string> = {
  none: "Changes nothing",
  read: "Reads only",
  write: "Writes data",
  external_action: "Acts outside the studio",
  handoff: "Hands the call over",
};

export function ToolRegistryPanel({ builder }: { builder: BuilderState }) {
  const { draft, selectedTools, setSelectedTools, toolRegistry } = builder;
  const contracts = new Map(
    draft?.toolBuildPlan?.tools.map((tool) => [tool.name, tool]),
  );

  return (
    <div className="builderForm">
      {builder.databaseReady ? null : (
        <Notice>Create the database before compiling the agent.</Notice>
      )}
      <ul className="toolChoices">
        {toolRegistry.map((tool) => {
          const contract = contracts.get(tool.name);
          const issue = draft?.toolValidation?.issues.find((item) => {
            return item.toolName === tool.name;
          });
          return (
            <li key={tool.name}>
              <label>
                <input
                  checked={selectedTools.includes(tool.name)}
                  name={`tool-${tool.name}`}
                  onChange={(event) => {
                    const { checked } = event.target;
                    setSelectedTools((current) => checked
                      ? [...new Set([...current, tool.name])]
                      : current.filter((name) => name !== tool.name));
                  }}
                  type="checkbox"
                />
                <strong>{tool.title}</strong>
                <p>{tool.description}</p>
                <small>
                  {[
                    contract ? EFFECTS[contract.sideEffect] : null,
                    contract?.confirmation.required ? "asks the caller first" : null,
                    tool.requiresKnowledge ? "needs documents" : null,
                  ].filter(Boolean).join(", ")}
                </small>
                {issue ? <small className="toolIssue">{issue.message}</small> : null}
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

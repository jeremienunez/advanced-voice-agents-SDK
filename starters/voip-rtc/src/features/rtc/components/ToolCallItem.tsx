import type { BrowserVoiceSessionSnapshot } from "@voiceagentsdk/core/client/browser";
import { Icon } from "../../../components/ui/Icon.js";
import { toolStatusLabel } from "../../../domain/runtime/conversation.js";

export function ToolCallItem({
  tool,
}: {
  tool: BrowserVoiceSessionSnapshot["toolCalls"][number];
}) {
  return (
    <li className={`toolCall ${tool.status}`}>
      <details>
        <summary>
          <Icon name="tool" size={16} />
          <span>{tool.name.replaceAll("_", " ")}</span>
          <small>{toolStatusLabel(tool.status)}</small>
        </summary>
        <pre>{pretty(tool.arguments)}</pre>
        {tool.result === null || tool.result === undefined
          ? null
          : <pre>{pretty(tool.result)}</pre>}
      </details>
    </li>
  );
}

function pretty(value: unknown): string {
  return typeof value === "string" ? value : JSON.stringify(value, null, 2) ?? "";
}

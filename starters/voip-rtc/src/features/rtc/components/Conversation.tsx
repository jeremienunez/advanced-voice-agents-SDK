import type { BrowserVoiceSessionSnapshot } from "@voiceagentsdk/core/client/browser";
import { useEffect, useRef } from "react";
import { conversationItems } from "../../../domain/runtime/conversation.js";
import { ToolCallItem } from "./ToolCallItem.js";

/** Distance from the bottom under which new lines keep the view pinned. */
const PIN_DISTANCE_PX = 80;

export function Conversation({
  agentName,
  ended,
  snapshot,
}: {
  agentName: string;
  ended: boolean;
  snapshot: BrowserVoiceSessionSnapshot;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const pinnedRef = useRef(true);
  const items = conversationItems(snapshot);
  const lastText = items.at(-1);

  useEffect(() => {
    const element = scrollRef.current;
    if (element && pinnedRef.current) element.scrollTop = element.scrollHeight;
  }, [items.length, lastText?.kind === "turn" ? lastText.text : null]);

  if (items.length === 0) {
    return (
      <div className="conversationEmpty">
        <p>
          {ended
            ? "Nothing was said during this call."
            : "What you and the agent say appears here, with every tool it uses."}
        </p>
      </div>
    );
  }

  return (
    <div
      className="conversation"
      onScroll={(event) => {
        const { clientHeight, scrollHeight, scrollTop } = event.currentTarget;
        pinnedRef.current = scrollHeight - scrollTop - clientHeight < PIN_DISTANCE_PX;
      }}
      ref={scrollRef}
      tabIndex={0}
    >
      <ol aria-live="polite">
        {items.map((item) => item.kind === "tool" ? (
          <ToolCallItem key={`tool-${item.id}`} tool={item.tool} />
        ) : (
          <li
            className={`turn ${item.role}${item.partial ? " partial" : ""}`}
            key={item.id}
          >
            {item.opens ? (
              <strong>{item.role === "assistant" ? agentName : "You"}</strong>
            ) : null}
            <p>{item.text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

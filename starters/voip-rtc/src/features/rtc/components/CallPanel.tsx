import { useState } from "react";
import { Segmented } from "../../../components/ui/Segmented.js";
import { callRecap } from "../../../domain/runtime/call-status.js";
import type { RtcCall } from "../../../hooks/useRtcLab.js";
import { CallRecap } from "./CallRecap.js";
import { Conversation } from "./Conversation.js";
import { TechnicalLog } from "./TechnicalLog.js";

type PanelTab = "conversation" | "technical";

export function CallPanel({
  agentName,
  call,
  showTechnical,
}: {
  agentName: string | null;
  call: RtcCall;
  showTechnical: boolean;
}) {
  const [tab, setTab] = useState<PanelTab>("conversation");
  const recap = callRecap(call.snapshot);
  const shown = showTechnical ? tab : "conversation";

  return (
    <aside aria-label="Call details" className="callPanel">
      {showTechnical ? (
        <div className="callPanelTabs">
          <Segmented
            label="Call details"
            onValueChange={setTab}
            options={[
              { value: "conversation", label: "Conversation" },
              { value: "technical", label: "Technical" },
            ]}
            value={shown}
          />
        </div>
      ) : null}
      {shown === "conversation" ? (
        <>
          {recap ? <CallRecap recap={recap} /> : null}
          <Conversation
            agentName={agentName ?? "Agent"}
            ended={Boolean(recap)}
            snapshot={call.snapshot}
          />
        </>
      ) : (
        <TechnicalLog call={call} />
      )}
    </aside>
  );
}

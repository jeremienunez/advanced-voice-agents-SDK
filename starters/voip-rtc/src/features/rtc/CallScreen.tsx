import { useState } from "react";
import { AgentWindow } from "../../components/connections/AgentWindow.js";
import { Button } from "../../components/ui/Button.js";
import { Notice } from "../../components/ui/Notice.js";
import type { CompiledAgentSummary } from "../../domain/builder/types.js";
import { callConnections } from "../../domain/runtime/call-connections.js";
import { callStatusLabel } from "../../domain/runtime/call-status.js";
import type { RtcCall } from "../../hooks/useRtcLab.js";
import { useTrackHistory } from "../../hooks/useTrackHistory.js";
import { CallBar } from "./components/CallBar.js";
import { CallPanel } from "./components/CallPanel.js";
import { CallSettings } from "./components/CallSettings.js";
import { CallTracks } from "./components/CallTracks.js";
import { ToolApprovals } from "./components/ToolApprovals.js";
import { VoiceOrb } from "./components/VoiceOrb.js";

export function CallScreen({
  agent,
  call,
  onChooseAgent,
  onOpenSetup,
  showTechnical,
}: {
  agent: CompiledAgentSummary | null;
  call: RtcCall;
  onChooseAgent: () => void;
  onOpenSetup: (() => void) | null;
  showTechnical: boolean;
}) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { selectedProvider, snapshot } = call;
  const agentName = agent?.publicAgentName ?? agent?.draftId ?? null;
  const connections = callConnections({
    agent,
    silent: call.audioMode === "silent",
    snapshot,
    voice: selectedProvider?.enabled
      ? [selectedProvider.label, call.voice].filter(Boolean).join(", ")
      : null,
  });
  const history = useTrackHistory(connections, call.isActive);

  return (
    <section className="callScreen">
      <div className="callStage">
        <header className="callHeader">
          <div>
            <h1>{agentName ?? "Default agent"}</h1>
            <p aria-live="polite" className={`callState ${snapshot.state}`}>
              {callStatusLabel(snapshot)}
            </p>
          </div>
          {call.isActive ? null : (
            <Button className="onStage" onClick={onChooseAgent}>
              {agentName ? "Change agent" : "Choose an agent"}
            </Button>
          )}
        </header>

        <div className="callWindow">
          <AgentWindow>
            <VoiceOrb
              affect={snapshot.affect}
              isMuted={snapshot.isMuted}
              outputBands={snapshot.outputBands}
              outputLevel={snapshot.outputLevel}
              state={snapshot.state}
            />
          </AgentWindow>
        </div>

        <CallTracks connections={connections} history={history} running={call.isActive} />

        <div className="callDock">
          <CallIssue call={call} onOpenSetup={onOpenSetup} />
          <ToolApprovals toolCalls={snapshot.toolCalls} voiceWsUrl={call.wsUrl} />
          {settingsOpen && !call.isActive ? (
            <CallSettings call={call} showTechnical={showTechnical} />
          ) : null}
          <CallBar
            call={call}
            onToggleSettings={() => setSettingsOpen((open) => !open)}
            settingsOpen={settingsOpen}
          />
        </div>
      </div>

      <CallPanel
        agentName={agentName}
        call={call}
        showTechnical={showTechnical}
      />
    </section>
  );
}

/** One problem at a time, the one that blocks the call first. */
function CallIssue({
  call,
  onOpenSetup,
}: {
  call: RtcCall;
  onOpenSetup: (() => void) | null;
}) {
  if (call.isActive) return null;
  const setup = onOpenSetup
    ? <Button onClick={onOpenSetup}>Open setup</Button>
    : undefined;
  if (call.configError) {
    return (
      <Notice action={setup} title="The voice server does not answer" tone="error">
        {call.configError}
      </Notice>
    );
  }
  if (!call.selectedProvider?.enabled) {
    return (
      <Notice action={setup} title="A voice key is missing" tone="warning">
        Add {call.selectedProvider?.missingEnv.join(" or ")} to start a call.
      </Notice>
    );
  }
  if (!call.snapshot.error) return null;
  return (
    <Notice title="The call stopped" tone="error">
      {call.snapshot.error}
      {call.audioMode === "microphone"
        ? ". To rule out the microphone, set the input to Silence in the call settings."
        : ""}
    </Notice>
  );
}

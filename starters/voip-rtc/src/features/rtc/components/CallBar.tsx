import { Button } from "../../../components/ui/Button.js";
import { formatDuration } from "../../../domain/shared/formatters.js";
import type { RtcCall } from "../../../hooks/useRtcLab.js";
import { VoiceMeter } from "./VoiceMeter.js";

export function CallBar({
  call,
  onToggleSettings,
  settingsOpen,
}: {
  call: RtcCall;
  onToggleSettings: () => void;
  settingsOpen: boolean;
}) {
  const { snapshot } = call;

  if (!call.isActive) {
    return (
      <div className="callBar">
        <Button
          aria-expanded={settingsOpen}
          className="onStage"
          icon="sliders"
          onClick={onToggleSettings}
        >
          {call.selectedProvider?.label ?? "Voice"}
          {call.voice ? `, ${call.voice}` : ""}
        </Button>
        <Button
          className="startCall"
          disabled={!call.canStart}
          icon="call"
          onClick={() => void call.startRtc()}
        >
          Start call
        </Button>
      </div>
    );
  }

  return (
    <div className="callBar live">
      <time className="callTimer">{formatDuration(snapshot.durationMs)}</time>
      <VoiceMeter bands={snapshot.outputBands} level={snapshot.outputLevel} />
      <Button
        aria-pressed={snapshot.isMuted}
        className="onStage"
        icon={snapshot.isMuted ? "micOff" : "mic"}
        onClick={() => call.client.toggleMute()}
      >
        {snapshot.isMuted ? "Unmute" : "Mute"}
      </Button>
      <Button
        className="endCall"
        icon="hangUp"
        onClick={() => call.client.disconnect()}
      >
        End
      </Button>
    </div>
  );
}

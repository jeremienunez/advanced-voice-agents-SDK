import type { BrowserVoiceAudioMode } from "@voiceagentsdk/core/client/browser";
import { Button } from "../../../components/ui/Button.js";
import { MotionForm } from "../../../components/ui/MotionForm.js";
import { SelectField } from "../../../components/ui/SelectField.js";
import { TextField } from "../../../components/ui/TextField.js";
import type { MicrophoneDiagnosticReport } from "../../../domain/runtime/microphone.js";
import type { RtcCall } from "../../../hooks/useRtcLab.js";

export function CallSettings({
  call,
  showTechnical,
}: {
  call: RtcCall;
  showTechnical: boolean;
}) {
  const selected = call.selectedProvider;
  const locked = !selected?.enabled;
  return (
    <MotionForm className="callSettings">
      <div className="fieldGrid">
        <SelectField
          label="Provider"
          name="provider"
          onValueChange={(id) => {
            const next = call.providerOptions.find((item) => item.id === id);
            if (!next) return;
            call.setProvider(next.id);
            call.setModel(next.defaultModel);
            call.setVoice(next.defaultVoice);
          }}
          options={call.providerOptions.map((item) => ({
            value: item.id,
            label: item.enabled ? item.label : `${item.label} (no key)`,
            disabled: !item.enabled,
          }))}
          value={call.provider}
        />
        <SelectField
          disabled={locked}
          label="Voice"
          name="voice"
          onValueChange={call.setVoice}
          options={optionsOf(selected?.voices)}
          value={call.voice}
        />
        <SelectField
          disabled={locked}
          label="Model"
          name="model"
          onValueChange={call.setModel}
          options={optionsOf(selected?.models)}
          value={call.model}
        />
        <SelectField
          label="Input"
          name="audioMode"
          onValueChange={(mode) => call.setAudioMode(mode as BrowserVoiceAudioMode)}
          options={[
            { value: "microphone", label: "Microphone" },
            { value: "silent", label: "Silence (connection test)" },
          ]}
          value={call.audioMode}
        />
      </div>
      {showTechnical ? (
        <TextField
          label="Server address"
          name="wsUrl"
          onValueChange={call.setWsUrl}
          value={call.wsUrl}
        />
      ) : null}
      <div className="micTest">
        <Button icon="mic" onClick={() => void call.runMicrophoneDiagnostic()}>
          Test the microphone
        </Button>
        <p role="status">{microphoneSummary(call.microphoneDiagnostic)}</p>
      </div>
    </MotionForm>
  );
}

function optionsOf(values: string[] = []) {
  return values.map((value) => ({ value, label: value }));
}

function microphoneSummary(report: MicrophoneDiagnosticReport | null): string {
  if (!report) return "";
  if (report.testStatus === "ok") {
    return `Working: ${report.audioInputs[0] ?? "default input"}.`;
  }
  if (!report.secureContext) {
    return "Browsers only open the microphone on https or localhost.";
  }
  if (report.permission === "denied") {
    return "The browser blocks the microphone for this page.";
  }
  if (report.audioInputCount === 0) return "No microphone found.";
  return report.errorMessage ?? "The microphone did not open.";
}

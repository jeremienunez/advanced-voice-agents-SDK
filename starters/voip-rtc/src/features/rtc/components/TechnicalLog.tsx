import { Facts } from "../../../components/ui/Facts.js";
import { formatKhz } from "../../../domain/shared/formatters.js";
import type { RtcCall } from "../../../hooks/useRtcLab.js";

export function TechnicalLog({ call }: { call: RtcCall }) {
  const { runtimeConfig, selectedProvider, snapshot } = call;
  const browserRate = runtimeConfig?.browserAudio.sampleRate ?? 24_000;
  return (
    <div className="technicalLog" tabIndex={0}>
      <Facts
        items={[
          { label: "Session", value: <code>{snapshot.sessionId ?? "None"}</code> },
          { label: "State", value: snapshot.state },
          { label: "Model", value: <code>{call.model || "Not selected"}</code> },
          { label: "Browser audio", value: `PCM16 mono, ${formatKhz(browserRate)}` },
          {
            label: "Model audio",
            value: selectedProvider
              ? `${formatKhz(selectedProvider.inputSampleRate)} in, ${formatKhz(selectedProvider.outputSampleRate)} out`
              : "Unknown",
          },
        ]}
      />
      <h2>Events</h2>
      {call.events.length === 0 ? (
        <p>SDK events appear here once a call starts.</p>
      ) : (
        <ol>
          {call.events.map((event) => (
            <li key={event.id}>
              <code>{event.label}</code>
              <time>{event.timestamp}</time>
              <span>{event.detail}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

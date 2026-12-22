import type { BrowserVoiceSessionSnapshot } from "@voiceagentsdk/core/client/browser";
import { formatDuration } from "../../../domain/shared/formatters.js";

type Learning = NonNullable<BrowserVoiceSessionSnapshot["learning"]>;

const LEARNING_LABELS: Record<Learning["status"], string> = {
  queued: "Learning from this call is queued",
  running: "Learning from this call",
  evaluated: "Checking what was learned",
  applied: "The agent learned from this call",
  pending_approval: "A change waits for your approval",
  rejected: "Nothing kept: the checks refused the change",
  failed: "Learning failed",
  skipped: "Nothing to learn from this call",
};

export function CallRecap({ recap }: { recap: BrowserVoiceSessionSnapshot }) {
  const turns = recap.transcript.filter((entry) => entry.isFinal).length;
  return (
    <section aria-label="Last call" className="callRecap">
      <h2>Call ended</h2>
      <dl>
        <div><dt>Duration</dt><dd>{formatDuration(recap.durationMs)}</dd></div>
        <div><dt>Turns</dt><dd>{turns}</dd></div>
        <div><dt>Tools used</dt><dd>{recap.toolCalls.length}</dd></div>
      </dl>
      {recap.learning ? (
        <p className={`learning ${recap.learning.status}`} role="status">
          <strong>{LEARNING_LABELS[recap.learning.status]}</strong>
          {recap.learning.message ?? recap.learning.error}
        </p>
      ) : null}
    </section>
  );
}

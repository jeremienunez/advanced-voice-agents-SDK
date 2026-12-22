import type {
  BrowserVoiceSessionSnapshot,
  ToolCallEntry,
} from "@voiceagentsdk/core/client/browser";
import { Panel } from "../../../components/ui/Panel.js";

const STATUS_LABELS: Record<ToolCallEntry["status"], string> = {
  pending: "Reçu",
  executing: "En cours",
  awaiting_confirmation: "À approuver",
  completed: "Terminé",
  failed: "Échec",
};

export function ToolCallsPanel({
  snapshot,
}: {
  snapshot: BrowserVoiceSessionSnapshot;
}) {
  return (
    <Panel title="Appels d'Outils" className="span2">
      {snapshot.toolCalls.length === 0 ? (
        <p className="muted">Aucun outil appelé pendant cette session.</p>
      ) : (
        <ol className="toolCallList">
          {snapshot.toolCalls.map((call) => (
            <li key={call.id} className={`toolCall ${call.status}`}>
              <strong>{call.name}</strong>
              <span className="toolCallStatus">{STATUS_LABELS[call.status]}</span>
              <code>{JSON.stringify(call.arguments)}</code>
              {call.result ? <code>→ {JSON.stringify(call.result)}</code> : null}
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}

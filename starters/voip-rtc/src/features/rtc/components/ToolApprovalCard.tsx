import { Button } from "../../../components/ui/Button.js";
import type { ToolApprovalView } from "../../../domain/runtime/tool-approvals.js";
import { formatDuration } from "../../../domain/shared/formatters.js";

export function ToolApprovalCard({
  view,
  onApprove,
  onReject,
  onDismiss,
}: {
  view: ToolApprovalView;
  onApprove: () => void;
  onReject: () => void;
  onDismiss: () => void;
}) {
  const { approval, canDecide, error, isSending, remainingMs } = view;
  const titleId = `approval-${approval.id}`;

  return (
    <article className="toolApprovalCard" aria-labelledby={titleId}>
      <header>
        <h3 id={titleId}>The agent asks to run “{approval.toolName.replaceAll("_", " ")}”</h3>
        {canDecide && remainingMs !== null ? (
          <span className="toolApprovalDeadline">
            Expires in {formatDuration(remainingMs)}
          </span>
        ) : null}
      </header>
      {approval.reason ? <p>{approval.reason}</p> : null}
      {approval.arguments.length > 0 ? (
        <dl>
          {approval.arguments.map((argument) => (
            <div key={argument.name}>
              <dt>{argument.name}</dt>
              <dd>{argument.value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p>No arguments.</p>
      )}
      {error ? <p className="toolApprovalError" role="alert">{error}</p> : null}
      {!canDecide && !error ? <p>This request expired. Nothing was run.</p> : null}
      <footer>
        {canDecide ? (
          <>
            <Button onClick={onReject} disabled={isSending}>Reject</Button>
            <Button onClick={onApprove} disabled={isSending} variant="primary">
              {isSending ? "Sending…" : "Approve"}
            </Button>
          </>
        ) : (
          <Button onClick={onDismiss}>Dismiss</Button>
        )}
      </footer>
    </article>
  );
}

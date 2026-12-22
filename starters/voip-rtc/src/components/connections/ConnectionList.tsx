import type { ReactNode } from "react";
import { CONNECTION_STATE_LABELS, type Connection } from "../../domain/shared/connection.js";
import "./styles/ConnectionList.css";

/** What the agent relies on, one row each. Rows open their step when they
    can be selected. */
export function ConnectionList({
  connections,
  label,
  onSelect,
}: {
  connections: Connection[];
  label: string;
  onSelect?: (id: string) => void;
}) {
  return (
    <ul aria-label={label} className="connectionList">
      {connections.map((connection) => {
        const className = `connection ${connection.track} ${connection.state}`;
        const content = <ConnectionText connection={connection} />;
        return (
          <li key={connection.id}>
            {onSelect ? (
              <button
                aria-current={connection.current ? "step" : undefined}
                className={className}
                disabled={connection.disabled}
                onClick={() => onSelect(connection.id)}
                type="button"
              >
                {content}
              </button>
            ) : (
              <div className={className}>{content}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function ConnectionText({ connection }: { connection: Connection }): ReactNode {
  return (
    <>
      <i aria-hidden="true" />
      <strong>{connection.label}</strong>
      <small>{connection.detail}</small>
      <span className="srOnly">{CONNECTION_STATE_LABELS[connection.state]}</span>
    </>
  );
}

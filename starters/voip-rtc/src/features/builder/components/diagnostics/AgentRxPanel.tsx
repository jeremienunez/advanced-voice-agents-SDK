import type { AgentRxDiagnosticReport } from "@voiceagentsdk/core/sdk";

export function AgentRxPanel({ report }: { report: AgentRxDiagnosticReport }) {
  return (
    <div className="agentRx">
      {report.violations.map((violation) => (
        <p className="agentRxIssue" key={`${violation.constraintId}-${violation.stepIndex}`}>
          <strong>{violation.category}</strong>
          {String(violation.evidence)}
        </p>
      ))}
      {report.violations.length > 0 && report.recommendation ? (
        <p>{report.recommendation}</p>
      ) : null}
      <ol>
        {report.trajectory.map((step) => (
          <li data-status={step.status} key={`${step.index}-${step.action}`}>
            <span>{step.action.replaceAll("_", " ")}</span>
            <small>{step.status}</small>
          </li>
        ))}
      </ol>
    </div>
  );
}

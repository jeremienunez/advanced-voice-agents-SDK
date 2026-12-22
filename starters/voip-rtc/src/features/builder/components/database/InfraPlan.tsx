import { Disclosure } from "../../../../components/ui/Disclosure.js";
import { StatusTag } from "../../../../components/ui/StatusTag.js";
import type {
  AgentInfraPlan,
  AgentLearningStoreBackendPlan,
} from "../../../../domain/builder/infra.js";

interface Service {
  configured: boolean;
  id: string;
  provider: string;
  reason: string;
  required: boolean;
  role: string;
}

export function InfraPlan({ plan }: { plan: AgentInfraPlan }) {
  const services = servicesOf(plan);
  return (
    <Disclosure
      aside={`${plan.computeTarget}, ${plan.isolation.replaceAll("_", " ")}`}
      title="Services behind it"
    >
      <ul className="serviceList">
        {services.map((service) => (
          <li key={service.id}>
            <strong>{service.role.replaceAll("_", " ")}</strong>
            <span>{service.provider}</span>
            <StatusTag
              tone={service.configured ? "ready" : service.required ? "warning" : "idle"}
            >
              {service.configured ? "Set up" : service.required ? "Missing" : "Optional"}
            </StatusTag>
            <small>{service.reason}</small>
          </li>
        ))}
      </ul>
      {plan.iac ? (
        <p>
          {plan.iac.artifacts.length} {plan.iac.target} files generated, first
          one <code>{plan.iac.artifacts[0]?.path}</code>.
        </p>
      ) : null}
      {plan.warnings?.map((warning) => <p key={warning}>{warning}</p>)}
    </Disclosure>
  );
}

function servicesOf(plan: AgentInfraPlan): Service[] {
  const stores = plan.storePlan;
  const learning: Array<AgentLearningStoreBackendPlan | undefined> = stores
    ? [
        stores.temporalWorkflow,
        stores.temporalMemory,
        stores.graphMemory,
        stores.auditStore,
        stores.vectorBackend,
      ]
    : [];
  return [
    ...plan.knowledgeBackends,
    ...learning
      .filter((store) => store !== undefined)
      .map((store) => ({ ...store, role: store.kind })),
  ];
}

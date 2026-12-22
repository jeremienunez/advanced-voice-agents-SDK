export type QualityGroup =
  | "audits"
  | "typechecks"
  | "builds"
  | "core-bdd"
  | "starter-bdd"
  | "protocol-bdd"
  | "package"
  | "e2e"
  | "browser-e2e";

export interface QualityStep {
  group: QualityGroup;
  command: string;
}

export const qualityMatrix: Record<QualityGroup, string[]> = {
  audits: [
    "audit:architecture",
    "audit:responsibility",
    "audit:loc",
    "audit:secrets",
    "audit:public-api",
    "audit:sdk-type-domains",
    "audit:sdk-type-imports",
    "audit:sdk-boundary",
    "audit:imports",
    "audit:tool-contracts",
  ],
  typechecks: [
    "typecheck:sdk",
    "typecheck:starters",
  ],
  builds: [
    "build:starters",
  ],
  "core-bdd": [
    "test:secret-hygiene:bdd",
    "test:log-redaction:bdd",
    "test:debug-audio:bdd",
    "test:voice-session-confirmation-boundary:bdd",
    "test:tool-confirmation-loop:bdd",
    "test:tool-argument-schema:bdd",
    "test:transcript-role-propagation:bdd",
    "test:voice-affect-side-channel:bdd",
    "test:cascaded-tool-timeout:bdd",
    "test:openai-tool-result-turn:bdd",
    "test:browser-tool-call-state:bdd",
    "test:browser-session-end:bdd",
    "test:audio-band-levels:bdd",
    "test:adaptive-learning-loop:bdd",
    "test:fastify-voice-adapter:bdd",
    "test:public-boundaries:bdd",
    "test:protocol-mailbox:bdd",
    "test:agent-mailbox-worker:bdd",
    "test:package-metadata:bdd",
    "test:agentrx-diagnostics:bdd",
    "test:runtime-tool-call",
  ],
  "starter-bdd": [
    "test:solid-seams",
    "test:llm-harness",
    "test:infra-runner:bdd",
    "test:infra-evolution-approval:bdd",
    "test:runtime-db-credentials:bdd",
    "test:secret-resolver:bdd",
    "test:tenant-resolver:bdd",
    "test:adapter-boundaries:bdd",
    "test:temporal-worker:bdd",
    "test:redis-memory:bdd",
    "test:graph-memory-adapters:bdd",
    "test:tool-contracts:bdd",
    "test:tool-registry-adapter:bdd",
    "test:voice-orb-geometry:bdd",
    "test:face-rig:bdd",
    "test:face-viseme:bdd",
    "test:face-liveliness:bdd",
    "test:holo-micromotion:bdd",
    "test:scene-deck:bdd",
    "test:agent-bank-view-model:bdd",
    "test:tool-approvals:bdd",
    "test:studio-navigation:bdd",
    "test:call-screen-model:bdd",
    "test:setup-page-model:bdd",
    "test:switchboard:bdd",
    "test:prompt-policy:bdd",
    "test:learning-preserves-server-policy:bdd",
    "test:model-cannot-self-confirm-tool:bdd",
    "test:pending-action-approval:bdd",
    "test:pending-action-expiry-quota:bdd",
    "test:pending-action-decision-routes:bdd",
    "test:pending-action-durability:bdd",
    "test:tool-execution-policy-engine:bdd",
    "test:starter-production-mode:bdd",
    "test:prompt-compiler-port:bdd",
    "test:event-sink-logger-port:bdd",
    "test:memory-store-port:bdd",
    "test:provider-factory:bdd",
    "test:media-bridge-factory:bdd",
    "test:db-adapter-registry:bdd",
    "test:store-adapter-contracts:bdd",
    "test:runtime-tool-authorization:bdd",
    "test:active-agent-assignment:bdd",
    "test:learning-active-assignment-scope:bdd",
    "test:builder-draft-ownership:bdd",
    "test:builder-route-ownership:bdd",
    "test:builder-session-filtering:bdd",
    "test:document-ingestion:bdd",
    "test:builder-system-roles:bdd",
    "test:learning",
    "test:learning:bdd",
    "test:infra-plan",
    "test:database-provisioning",
  ],
  "protocol-bdd": [
    "test:a2a-mailbox-router:bdd",
    "test:a2a-mailbox-mcp-tools:bdd",
    "test:a2a-json-rpc-adapter:bdd",
    "test:mcp-tool-adapter:bdd",
    "test:mcp-json-rpc-adapter:bdd",
    "test:mcp-streamable-http-adapter:bdd",
    "test:a2a-mailbox-routes:bdd",
    "test:mcp-routes:bdd",
  ],
  package: [
    "pack:dry-run",
  ],
  e2e: [
    "test:rtc-e2e",
  ],
  "browser-e2e": [
    "test:browser-e2e",
  ],
};

/** Tests that need real credentials or a provisioned database, so no suite can
    run them unattended. Every other test script must belong to a group. */
export const environmentBoundTests = [
  "test:db",
  "test:knowledge-tool",
];

export const qualitySuites = {
  solid: [
    "audits",
    "typechecks",
    "builds",
    "starter-bdd",
    "core-bdd",
    "protocol-bdd",
    "e2e",
  ],
  /* Needs a Chromium: pnpm --filter @voiceagentsdk/starter-voip-rtc exec
     playwright-core install chromium */
  browser: [
    "browser-e2e",
  ],
} satisfies Record<string, QualityGroup[]>;

export function stepsForSuite(suite: keyof typeof qualitySuites): QualityStep[] {
  return qualitySuites[suite].flatMap((group) => {
    return qualityMatrix[group].map((command) => ({ group, command }));
  });
}

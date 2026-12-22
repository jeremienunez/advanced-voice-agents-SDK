# VOIP RTC Starter

Reusable Bun + React/Vite starter for validating browser RTC voice flows around
`@voiceagentsdk/core`.

It is intentionally not a product example. It is a starter kit for future VOIP
projects:

- Bun WebSocket voice server.
- React/Vite studio: agents, builder, call and setup screens.
- Runtime provider configuration exposed through `GET /config`.
- Gemini Live and OpenAI Realtime provider wiring.
- Browser PCM16 24 kHz capture/playback through SDK worklets.
- Server-side sample-rate adaptation for provider contracts
  (Gemini 16 kHz input, browser/OpenAI 24 kHz).
- Reusable SDK bridge through `BrowserVoiceService`.
- Provider-agnostic builder LLM harness for prompt planning, autonomous
  research, and teacher verification.
- Post-session learning loop with async status, Redis TTL memory, graph memory,
  audit metadata, rollbackable agent versions, and BDD coverage.

## Repository Layout

```text
server/
  app/           bootstrap and environment composition
  builder/       domain rules, adapters, request normalization, state, workflows
  http/          route composition and guards
  learning/      post-session learning workflow and memory/graph stores
  runtime/       compiled agent, prompt compiler, runtime tools
  voice/         voice service composition and tenant/tool policies
src/
  features/      UI feature slices; feature CSS lives in local styles/
  components/    shared UI and layout primitives
  domain/        UI-only domain models and view state
  api/           browser API clients
  styles/        global CSS only
scripts/
  dev/           local dev launchers
  infra/         infra planning/apply helpers
  harnesses/     scenario harnesses
  tests/         BDD, integration, E2E, shared helpers, fixtures
```

## Flow

```mermaid
flowchart LR
  React[React call screen] --> Client[BrowserVoiceSessionClient]
  Client --> WS[/voice/ws]
  WS --> Service[BrowserVoiceService]
  Service --> Session[RealtimeVoiceSession]
  Session --> Provider[Gemini Live or OpenAI Realtime]
```

## Builder Flow

```mermaid
flowchart TD
  Identity[Identity + Intent] --> PromptPlan[/builder/prompt-plan]
  PromptPlan --> LLM[Builder LLM harness]
  LLM --> Draft[AgentBuildDraft]
  Draft --> Knowledge[Knowledge + Research]
  Knowledge --> ResearchLLM[Research LLM task]
  ResearchLLM --> Teacher[Verifier LLM task]
  Knowledge --> Database[Postgres/pgvector plan]
  Database --> Compile[CompiledAgentArtifact]
  Compile --> RTC[Call session agent id]
```

The builder harness exposes model profiles by role:

Builder-controlled JSON, selected tools, and document excerpts are quoted as
untrusted data blocks before they enter LLM prompts.
Compiled final prompts are linted for required identity, safety, tool,
confirmation, uncertainty, and success invariants before activation.

Created agents and builder system roles are separate SDK concepts. Drafts and
compiled artifacts represent agents that users create and operate. Planner,
researcher, verifier, prompt-composer, database-planner, and tool-planner roles
belong to `draft.builderSystem.modelSelections`; they configure the creation
system and are not part of the public agent identity.

| Role | Purpose | Providers |
| --- | --- | --- |
| `builder.planner` | prompt, knowledge, database, and final prompt planning | DeepSeek, Qwen, Kimi, Gemini |
| `builder.researcher` | autonomous budget-aware research briefs | DeepSeek, Qwen, Kimi |
| `builder.verifier` | teacher checks and follow-up query generation | DeepSeek, Qwen, Kimi, Gemini |

## Builder Infra Plan

Database planning now also creates `draft.infraPlan`. The onboarding script can
turn that contract into plan-only dev output, local K3s resources, kubectl
applies, or an opt-in OpenTofu/cloud-init external runner.

```mermaid
flowchart LR
  Draft[Agent draft] --> DB[DatabaseBuildPlan]
  DB --> Infra[AgentInfraPlan]
  Infra --> PG[Postgres pgvector]
  Infra -. optional .-> Milvus[Milvus]
  Infra -. optional .-> Graph[Graph DB]
  Infra -. optional .-> Redis[Redis]
```

Intent routing rules are intentionally simple in this slice:

- Postgres/pgvector is always planned as `postgres-primary`.
- Milvus appears when `BUILDER_VECTOR_BACKEND=milvus`, `MILVUS_URL` is set, or
  the intent looks vector/scale heavy.
- Graph appears when the knowledge plan enables KG, graph env is present, or
  the intent talks about entities/relationships.
- Milvus and external graph backends are `starter` owned and `planned_only`
  until promoted to reusable SDK adapter packages with contract tests.
- Redis appears when `REDIS_URL` is set or the intent asks for cache/session
  state.
- `BUILDER_INFRA_COMPUTE_TARGET`, `BUILDER_INFRA_ISOLATION`, and
  `BUILDER_INFRA_PROVISIONING_MODE` prepare the VM/K3s/Kubernetes/IaC path.
- Database provisioning validation keeps generated SQL as planning material and
  rejects non-vector extensions, extension options, `CREATE TABLE AS SELECT`,
  arbitrary function calls, and expression indexes before server-owned
  templates apply.
- Server-owned Postgres templates set a provisioning `statement_timeout`,
  create a per-agent no-login runtime role, set its runtime timeout, and grant
  only schema `USAGE` plus table `SELECT`.
- Runtime knowledge search resolves a per-agent DB credential ref such as
  `AGENT_DB_RUNTIME_URL_<SCHEMA>` from env in dev mode. If that ref exists on the
  compiled agent, the runtime does not fall back to shared `DATABASE_URL`.

When an infra plan is valid, the starter attaches an `iac` bundle to the draft:

| Target | Generated artifacts |
| --- | --- |
| `local` | `agent-infra.plan.json`, `local/README.txt` |
| `vm` | `agent-infra.plan.json`, `vm/agent.auto.tfvars.json`, `vm/cloud-init.yaml` |
| `k3s` | namespace/config/network YAML plus `k3s/agent.auto.tfvars.json` |
| `kubernetes` | namespace/config/network YAML plus `kubernetes/agent.auto.tfvars.json` |
| `managed` | `agent-infra.plan.json`, `managed/agent.auto.tfvars.json` |

These files contain secret names, not secret values. `pnpm run infra:apply`
writes them under `.builder-state/iac`. Depending on
`BUILDER_INFRA_APPLY_DRIVER`, it stays in dev-local mode, creates or reuses a
Docker-backed K3s cluster, applies Kubernetes manifests with `kubectl`, or runs
the external OpenTofu/cloud-init runner. The external runner requires
`BUILDER_INFRA_TOFU_MODULE_DIR`, forwards only allowlisted process env, validates
VM cloud-init before `tofu apply`, and refuses local targets or destroy.

The `Setup` screen says what is missing before the first call. It checks
Docker, kubectl, K3s readiness, Terraform/OpenTofu availability, writes
allowlisted runtime/auth/infra values to ignored `.env.local`, and guides
non-dev users through preview, local apply, and status checks. Destructive
cleanup is kept behind an advanced confirmation. The form also warns when the
runtime is missing at least one Gemini/OpenAI voice key, at least one
DeepSeek/Qwen builder key, or the database plus embedding keys needed for RAG.

Onboarding infra commands:

```bash
pnpm run infra:plan
pnpm run infra:apply
pnpm run infra:status
pnpm run infra:destroy
```

Useful apply env vars:

- `BUILDER_INFRA_APPLY_DRIVER=dev-local` keeps onboarding in plan-only dev mode.
- `BUILDER_INFRA_APPLY_DRIVER=external` runs OpenTofu/cloud-init for non-local
  targets.
- `BUILDER_INFRA_APPLY_DRIVER=k3s-docker` creates local K3s through Docker.
- `BUILDER_INFRA_APPLY_DRIVER=kubectl` applies to the active kubectl context.
- `BUILDER_INFRA_TOFU_MODULE_DIR` points to the OpenTofu module directory for
  the external runner.
- `BUILDER_INFRA_K3S_IMAGE` defaults to `rancher/k3s:v1.31.5-k3s1`.
- `BUILDER_INFRA_K3S_PORT` defaults to `16443`.
- `AGENT_DB_RUNTIME_URL_<SCHEMA>` provides the per-agent runtime Postgres URL in
  dev mode; the infra plan emits the exact env name for each schema.

## Post-Session Learning

The starter can automatically improve an active compiled agent after an RTC
session ends. The voice session closes first; learning then continues
asynchronously and emits `learning.status` updates to the call screen.

```mermaid
flowchart LR
  End[RTC session ended] --> Queue[Temporal workflow port]
  Queue --> Redis[Redis TTL memory]
  Queue --> Graph[Graph memory]
  Queue --> Evolution[Append agent version]
  Evolution --> Bank[Agent Bank rollback]
```

The learning plan is attached to `draft.infraPlan.storePlan` only when
`AGENT_LEARNING_ENABLED` is active. Store provisioning is delayed until the
learning workflow runs at session end, so builder planning does not eagerly
create Redis, Temporal, graph, or audit resources.

Learning writes are scoped by tenant, agent, and user. The local workflow
classifies summaries, user preferences, failed intents, missing tools, graph
entities and relations, then appends a validated agent version. Guardrails keep
versions append-only, keep a rollback pointer, audit every apply/rollback, redact
secret-looking learned memory, and forbid destructive infra migration.

The call screen shows the closed loop: after the call, its recap goes through
`queued`, `running`, `evaluated`, and a terminal learning status. In demo mode,
prompt-safe learning can append a new agent version while tool and infra changes
remain approval-gated.

Required/optional learning env:

| Env var | Purpose |
| --- | --- |
| `AGENT_LEARNING_ENABLED` | Enables post-session learning, default `true`. |
| `AGENT_LEARNING_PROFILE` | `observe`, `memory_only`, `memory_and_candidates`, `auto_apply_prompt_safe`, or `approval_required`; starter default is `auto_apply_prompt_safe` for demo visibility. |
| `AGENT_LEARNING_WORKFLOW_DRIVER` | `local` keeps dev learning in-process; `temporal` dispatches to a Temporal worker. |
| `AGENT_RUNTIME_MEMORY_DRIVER` | `local` keeps runtime memory in-process; `redis` uses the Redis runtime memory adapter. |
| `AGENT_RUNTIME_MEMORY_NAMESPACE` | Redis key namespace for runtime memory, default `agent-runtime`. |
| `AGENT_RUNTIME_MEMORY_TTL_SECONDS` | TTL for runtime memory records, default `86400`. |
| `AGENT_PENDING_ACTION_DRIVER` | `local` keeps tool approvals in-process; `redis` keeps them across restarts and servers. Production mode refuses `local`. |
| `AGENT_PENDING_ACTION_NAMESPACE` | Redis key namespace for tool approvals, default `agent-runtime`. |
| `AGENT_PENDING_ACTION_TTL_SECONDS` | Time left to decide, default `900`. |
| `AGENT_PENDING_ACTION_MAX_OPEN_PER_SESSION` | Open approvals allowed per voice session, default `5`. |
| `AGENT_LEARNING_MEMORY_DRIVER` | `local` keeps dev memory in-process; `redis` uses the production Redis memory adapter. |
| `AGENT_LEARNING_MEMORY_NAMESPACE` | Redis key namespace for temporal learned memory, default `agent-learning`. |
| `AGENT_LEARNING_MEMORY_TTL_SECONDS` | TTL for Redis temporal memory, default `2592000`. |
| `REDIS_URL` | Required by every `redis` driver above. |
| `TEMPORAL_ADDRESS` | Required Temporal endpoint or local worker address. |
| `TEMPORAL_NAMESPACE` | Temporal namespace, default `default`. |
| `TEMPORAL_TASK_QUEUE` | Temporal task queue, default `agent-learning`. |
| `TEMPORAL_WORKFLOW_TYPE` | Workflow type started by the Temporal worker adapter, default `learnFromSession`. |
| `DATABASE_URL` | Required for audit/source store and default Postgres graph memory. |
| `AGENT_LEARNING_GRAPH_DRIVER` | `local`, `postgres`, `neo4j`, or `memgraph`; unset keeps Postgres when `DATABASE_URL` exists. |
| `NEO4J_URI` / `MEMGRAPH_URI` / `GRAPH_DATABASE_URL` | Optional external graph backend. |

BDD and regression checks:

```bash
pnpm --filter @voiceagentsdk/starter-voip-rtc test:learning
pnpm --filter @voiceagentsdk/starter-voip-rtc test:learning:bdd
pnpm --filter @voiceagentsdk/starter-voip-rtc test:learning-preserves-server-policy:bdd
pnpm --filter @voiceagentsdk/starter-voip-rtc test:model-cannot-self-confirm-tool:bdd
pnpm --filter @voiceagentsdk/starter-voip-rtc test:tool-execution-policy-engine:bdd
pnpm --filter @voiceagentsdk/starter-voip-rtc test:starter-production-mode:bdd
pnpm --filter @voiceagentsdk/starter-voip-rtc test:temporal-worker:bdd
pnpm --filter @voiceagentsdk/starter-voip-rtc test:rtc-e2e
```

## Run

```bash
cp .env.example .env
pnpm --filter @voiceagentsdk/starter-voip-rtc dev
```

Open `http://localhost:5177`.

The page is served to this machine only. To open it from a phone on the same
network, start with `VITE_DEV_HOST=0.0.0.0`, and stop it when you are done.

No provider key yet? `RTC_E2E_FAKE_PROVIDER=1` simulates the realtime model. In
the call settings pick the `Silence` input and start: an agent built with
`schedule_follow_up` asks for an approval, so the whole loop can be tried.

The studio opens on your agents. `Setup` lists the keys and services still
missing.

To look around without a server or a key, `pnpm demo` runs the studio with
sample agents and a scripted, silent call (`VITE_STUDIO_DEMO=1`, client only).

The server listens on `http://localhost:8787` by default and exposes:

- `GET /health`
- `GET /config`
- `GET /voice/ws`
- `GET /.well-known/agent-card.json`
- `POST /a2a`
- `POST /mcp`

## Route Cheat Sheet

| Route | Purpose |
| --- | --- |
| `GET /health` | Server status and active session count. |
| `GET /config` | Runtime providers, models, voices, and audio contracts. |
| `GET /voice/ws` | Browser voice WebSocket endpoint. |
| `GET /.well-known/agent-card.json` | A2A Agent Card with JSON-RPC supported interface for mailbox interoperability. |
| `POST /a2a` | A2A JSON-RPC mailbox task endpoint returning A2A `task`/`message` objects. |
| `POST /mcp` | MCP Streamable HTTP JSON-RPC tools endpoint; pass `agentId` to select a compiled draft and use A2A mailbox tools. Use `Accept: application/json, text/event-stream`; `initialize.params.protocolVersion` can negotiate `2025-11-25`, then send `MCP-Protocol-Version` on later requests. |
| `GET /builder/config` | Builder provider/tool availability. |
| `GET /builder/onboarding` | Dependency checks plus redacted `.env.local` state. |
| `GET /builder/session` | Active compiled builder session. |
| `GET /builder/agents` | Agent bank. |
| `POST /builder/agents/rollback` | Roll back a learned agent to the previous compiled artifact. |
| `POST /builder/prompt-plan` | Create a draft from identity and intent. |
| `POST /builder/autonomous-knowledge` | Research, plan, provision, compile knowledge. |
| `POST /builder/compile-agent` | Compose final prompt and activate the agent. |
| `POST /builder/runtime/pending-actions/:id/approve` | Run an action waiting for a confirmation, then tell the voice session. |
| `POST /builder/runtime/pending-actions/:id/reject` | Decline it without running anything. |
| `POST /builder/onboarding/env` | Save allowlisted onboarding keys to `.env.local`. |
| `POST /builder/onboarding/infra/:action` | Run `plan`, `apply`, `status`, or `destroy`. |

## Control Plane Auth

`/builder/*`, `/a2a`, `/mcp`, and `/voice/ws` are protected through the SDK `AuthTicketPort`.
This starter provides a dev-token verifier using `VOICE_DEV_AUTH_TOKEN`; an
application can replace it with its own session, JWT, or one-time WebSocket
ticket verifier.

`VOICE_STARTER_MODE` controls whether starter-only fallbacks are allowed:

| Mode | Behavior |
| --- | --- |
| `local` | Keeps local DX fallbacks such as query identity, dev-token auth, global active draft, and local memory. |
| `demo` | Reserved for deployed demos that still bind explicit app adapters. |
| `production` | Refuses query identity, query tokens, the dev-token verifier, implicit active agent fallback, local runtime memory, and in-memory tool approvals. |

The voice runtime receives the verifier result as user context. Query params
such as `tenantId` and `userId` are only dev-mode requested identity hints, not
the trusted runtime identity source.

When `VOICE_STARTER_MODE=production`, a downstream app must inject production
adapters instead of relying on local fallbacks:

- `AuthTicketPort` or equivalent verifier for builder and voice routes;
- app-owned `builderService` that authorizes explicit runtime agent IDs;
- app-owned learning service or durable workflow driver;
- scoped `TenantResolverPort`;
- runtime memory store that is not local in-memory state.

Builder drafts are owned by the verified builder identity at creation time.
Privileged database/knowledge workflows reload the stored draft by `draftId`,
check that owner, and ignore request-supplied draft payloads.

## Runtime Configuration

Provider setup is env-driven and UI-discoverable. Set `GEMINI_API_KEY` or
`OPENAI_API_KEY`, then the browser lab pulls available providers, models, voices,
and audio contracts from `/config`.

Useful env vars:

- `DEFAULT_REALTIME_PROVIDER=gemini`
- `VOICE_STARTER_MODE=local` (`production` refuses local-only fallbacks)
- `GEMINI_API_KEY`
- `GEMINI_REALTIME_MODEL` defaults to `gemini-3.1-flash-live-preview`
- `GEMINI_REALTIME_VOICE`
- `OPENAI_API_KEY`
- `OPENAI_REALTIME_MODEL`
- `OPENAI_REALTIME_VOICE`
- `VOICE_DEBUG_AUDIO` (`local` enables OpenAI audio dumps outside production)
- `VOICE_DEBUG_AUDIO_DIR` (must stay under cwd or system temp)

Builder and knowledge env vars:

- `VOICE_SERVER_HOST`
- `VOICE_ALLOWED_ORIGINS`
- `VOICE_DEV_AUTH_TOKEN`
- `VITE_VOICE_DEV_AUTH_TOKEN`
- `BUILDER_PROMPT_PROVIDER`
- `BUILDER_RESEARCH_PROVIDER`
- `BUILDER_RESEARCH_MODEL`
- `BUILDER_KNOWLEDGE_VERIFICATION_PROVIDER`
- `BUILDER_KNOWLEDGE_VERIFICATION_MODEL`
- `BUILDER_KNOWLEDGE_VERIFICATION_MAX_TOKENS`
- `BUILDER_DOCUMENT_PARSE_TIMEOUT_MS`
- `BUILDER_DOCUMENT_INGESTION_QUOTA_PER_IP`
- `BUILDER_DOCUMENT_INGESTION_QUOTA_WINDOW_MS`
- `DEEPSEEK_API_KEY`
- `DEEPSEEK_MODEL`
- `QWEN_API_KEY` or `DASHSCOPE_API_KEY`
- `QWEN_MODEL` or `DASHSCOPE_MODEL`
- `KIMI_API_KEY` or `MOONSHOT_API_KEY`
- `KIMI_MODEL`
- `GEMINI_API_KEY`
- `GEMINI_TEXT_MODEL`
- `VOYAGE_API_KEY`
- `VOYAGE_EMBEDDING_MODEL`
- `VOYAGE_EMBEDDING_DIMENSIONS`
- `DATABASE_URL`
- `BUILDER_INFRA_COMPUTE_TARGET`
- `BUILDER_INFRA_ISOLATION`
- `BUILDER_INFRA_PROVISIONING_MODE`
- `BUILDER_VECTOR_BACKEND`
- `MILVUS_URL` or `MILVUS_ADDRESS`
- `NEO4J_URI`, `MEMGRAPH_URI`, or `GRAPH_DATABASE_URL`
- `AGENT_LEARNING_GRAPH_DRIVER`
- `AGENT_LEARNING_ENABLED`
- `AGENT_LEARNING_WORKFLOW_DRIVER`
- `AGENT_RUNTIME_MEMORY_DRIVER`
- `AGENT_RUNTIME_MEMORY_NAMESPACE`
- `AGENT_RUNTIME_MEMORY_TTL_SECONDS`
- `AGENT_PENDING_ACTION_DRIVER`
- `AGENT_PENDING_ACTION_NAMESPACE`
- `AGENT_PENDING_ACTION_TTL_SECONDS`
- `AGENT_PENDING_ACTION_MAX_OPEN_PER_SESSION`
- `AGENT_LEARNING_MEMORY_DRIVER`
- `AGENT_LEARNING_MEMORY_NAMESPACE`
- `AGENT_LEARNING_MEMORY_TTL_SECONDS`
- `REDIS_URL`
- `TEMPORAL_ADDRESS`
- `TEMPORAL_NAMESPACE`
- `TEMPORAL_TASK_QUEUE`
- `TEMPORAL_WORKFLOW_TYPE`

## Commands

```bash
pnpm --filter @voiceagentsdk/starter-voip-rtc dev
pnpm --filter @voiceagentsdk/starter-voip-rtc infra:apply
pnpm --filter @voiceagentsdk/starter-voip-rtc typecheck
pnpm --filter @voiceagentsdk/starter-voip-rtc harness:route-wines
pnpm --filter @voiceagentsdk/starter-voip-rtc test:knowledge-tool
pnpm --filter @voiceagentsdk/starter-voip-rtc test:infra-plan
pnpm --filter @voiceagentsdk/starter-voip-rtc test:adapter-boundaries:bdd
pnpm --filter @voiceagentsdk/starter-voip-rtc test:temporal-worker:bdd
pnpm --filter @voiceagentsdk/starter-voip-rtc test:redis-memory:bdd
pnpm --filter @voiceagentsdk/starter-voip-rtc test:graph-memory-adapters:bdd
pnpm --filter @voiceagentsdk/starter-voip-rtc test:infra-evolution-approval:bdd
pnpm --filter @voiceagentsdk/starter-voip-rtc test:infra-runner:bdd
pnpm --filter @voiceagentsdk/starter-voip-rtc test:event-sink-logger-port:bdd
pnpm --filter @voiceagentsdk/starter-voip-rtc test:memory-store-port:bdd
pnpm --filter @voiceagentsdk/starter-voip-rtc test:prompt-compiler-port:bdd
pnpm --filter @voiceagentsdk/starter-voip-rtc test:prompt-policy:bdd
pnpm --filter @voiceagentsdk/starter-voip-rtc test:learning-preserves-server-policy:bdd
pnpm --filter @voiceagentsdk/starter-voip-rtc test:model-cannot-self-confirm-tool:bdd
pnpm --filter @voiceagentsdk/starter-voip-rtc test:tool-execution-policy-engine:bdd
pnpm --filter @voiceagentsdk/starter-voip-rtc test:starter-production-mode:bdd
pnpm --filter @voiceagentsdk/starter-voip-rtc test:runtime-tool-authorization:bdd
pnpm --filter @voiceagentsdk/starter-voip-rtc test:runtime-db-credentials:bdd
pnpm --filter @voiceagentsdk/starter-voip-rtc test:builder-draft-ownership:bdd
pnpm --filter @voiceagentsdk/starter-voip-rtc test:document-ingestion:bdd
pnpm --filter @voiceagentsdk/starter-voip-rtc test:database-provisioning
pnpm --filter @voiceagentsdk/starter-voip-rtc test:learning
pnpm --filter @voiceagentsdk/starter-voip-rtc test:learning:bdd
pnpm --filter @voiceagentsdk/starter-voip-rtc test:rtc-e2e
pnpm --filter @voiceagentsdk/starter-voip-rtc test:browser-e2e
```

Root-level debug regression:

```bash
pnpm test:debug-audio:bdd
```

`test:debug-audio:bdd` covers OpenAI audio dump local-only gating, `0700`/`0600`
permissions, WAV finalization, and cleanup.

`test:document-ingestion:bdd` covers upload bounds, type allowlists, xlsx caps,
parser timeouts, and IP quotas before parsed content can feed knowledge.

`test:prompt-policy:bdd` covers the immutable server-owned policy suffix added
after generated final prompts, including tool authorization boundaries.

`test:prompt-compiler-port:bdd` covers runtime instruction compilation through
`PromptCompilerPort`, including compiled artifacts, fallback SDK prompts, runtime
tool names, and knowledge policy.

`test:event-sink-logger-port:bdd` covers browser voice session/state/tool/error
and learning events through `EventSinkPort`, plus redacted console and noop
logger adapters.

`test:memory-store-port:bdd` covers runtime memory reads/writes through
`MemoryStorePort`, scoped in-memory storage, voice session injection, and
env-selected Redis.

`test:runtime-tool-authorization:bdd` covers runtime filtering of executable
tools against the compiled server-selected tool list.

## Production Notes

The server binds to loopback by default, restricts browser origins, and requires
`VOICE_DEV_AUTH_TOKEN` when used in production or exposed off loopback. For real
production apps, replace the dev token with a proper identity-backed
single-use WebSocket ticket flow.

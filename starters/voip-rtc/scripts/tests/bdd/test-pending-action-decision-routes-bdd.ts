import {
  createInMemoryPendingActionPort,
  ToolExecutionPolicyEngine,
  type ToolConfirmationResolution,
  type VoiceSessionTool,
} from "@voiceagentsdk/core/server";
import type { PendingActionPort } from "@voiceagentsdk/core/sdk";
import type { WsData } from "../../../server/adapters/bun/voice-socket-adapter.js";
import { createFetchHandler } from "../../../server/http/routes.js";
import { createRuntimePendingActionApprovalService } from "../../../server/voice/pending-action-approval.js";
import { serverEnv } from "../fixtures/solid-seams/fixtures.js";
import { assert } from "../shared/assertions.js";

const ORIGIN = "http://localhost:5177";

const results = [
  await scenarioDecisionsReachTheVoiceSession(),
  await scenarioConcurrentApprovalsRunTheToolOnce(),
  await scenarioUnknownAndForeignActionsLookAlike(),
  await scenarioExpiredRequestIsRefusedAndReported(),
  await scenarioMissingToolDoesNotConsumeTheApproval(),
  await scenarioToolFailureIsRecordedAndReported(),
  await scenarioRefusedAfterApprovalIsClosed(),
  await scenarioLostSessionDoesNotUndoTheDecision(),
  await scenarioStoreFailureStaysPrivate(),
  await scenarioLearningRouteFailuresAreReadable(),
];

console.log(JSON.stringify({ status: "ok", results }, null, 2));

async function scenarioDecisionsReachTheVoiceSession() {
  const lab = createLab();
  await lab.ask();
  const approved = await lab.decide("approve");
  assert(approved.status === 200 && approved.body.status === "executed", describe(approved));
  await lab.ask();
  const rejected = await lab.decide("reject");
  assert(rejected.status === 200 && rejected.body.status === "rejected", describe(rejected));

  assert(lab.notified.length === 2, "each decision must be reported once");
  const [first, second] = lab.notified;
  assert(
    first.sessionId === "session-1" && first.status === "executed" &&
      JSON.stringify(first.result) === JSON.stringify({ scheduled: "Contract" }),
    `the session must receive the tool result, got ${JSON.stringify(first)}`,
  );
  assert(second.status === "rejected", "the session must learn about the refusal");
  assert(lab.calls.length === 1, "a rejected action must not run");
  return "decisions-reach-the-voice-session";
}

async function scenarioConcurrentApprovalsRunTheToolOnce() {
  const lab = createLab();
  await lab.ask();
  const answers = await Promise.all([
    lab.decide("approve"),
    lab.decide("approve"),
    lab.decide("approve"),
  ]);
  const statuses = answers.map((answer) => answer.status).sort().join();
  assert(statuses === "200,409,409", `one decision must win, got ${statuses}`);
  assert(lab.calls.length === 1, `the tool must run once, ran ${lab.calls.length} times`);
  assert((await lab.decide("approve")).status === 409, "a decided action must stay decided");
  assert(lab.notified.length === 1, "only the winning decision must be reported");
  return "concurrent-approvals-run-the-tool-once";
}

async function scenarioUnknownAndForeignActionsLookAlike() {
  const foreign = createLab({ identity: { tenantId: "tenant-b", userId: "user-a" } });
  await foreign.ask();
  const colleague = createLab({ identity: { tenantId: "tenant-a", userId: "user-b" } });
  await colleague.ask();
  const empty = createLab();
  const answers = [
    await foreign.decide("approve"),
    await colleague.decide("reject"),
    await empty.decide("approve"),
  ];
  for (const answer of answers) {
    assert(answer.status === 404, describe(answer));
    assert(answer.body.error === answers[2].body.error, "an existing id must not be disclosed");
  }
  assert(foreign.calls.length + colleague.calls.length === 0, "a foreign action must not run");
  return "unknown-and-foreign-actions-look-alike";
}

async function scenarioExpiredRequestIsRefusedAndReported() {
  let now = Date.parse("2026-01-01T00:00:00.000Z");
  const lab = createLab({ now: () => new Date(now) });
  await lab.ask();
  now += 60_001;
  const answer = await lab.decide("approve");
  assert(answer.status === 409 && answer.body.error?.includes("expired"), describe(answer));
  assert(lab.calls.length === 0, "an expired action must not run");
  assert(lab.notified[0]?.status === "expired", "the session must learn that it expired");
  return "expired-request-is-refused-and-reported";
}

async function scenarioMissingToolDoesNotConsumeTheApproval() {
  let isAvailable = false;
  const lab = createLab({ isToolAvailable: () => isAvailable });
  await lab.ask();
  const missing = await lab.decide("approve");
  assert(missing.status === 409 && missing.body.error?.includes("not available"), describe(missing));
  isAvailable = true;
  assert((await lab.decide("approve")).status === 200, "the request must still be open");
  return "missing-tool-does-not-consume-the-approval";
}

async function scenarioToolFailureIsRecordedAndReported() {
  const lab = createLab({ run: () => { throw new Error("CRM is down"); } });
  await lab.ask();
  const answer = await lab.decide("approve");
  assert(answer.status === 502 && answer.body.error?.includes("CRM is down"), describe(answer));
  assert((await lab.stored())?.status === "failed", "the failure must be recorded");
  assert(lab.notified[0]?.status === "failed", "the session must learn about the failure");
  return "tool-failure-is-recorded-and-reported";
}

async function scenarioRefusedAfterApprovalIsClosed() {
  let isAuthorized = true;
  const lab = createLab({ authorize: () => isAuthorized });
  await lab.ask();
  isAuthorized = false;
  const answer = await lab.decide("approve");
  assert(answer.status === 502, describe(answer));
  assert(lab.calls.length === 0, "a revoked tool must not run");
  assert(
    (await lab.stored())?.status === "failed",
    "an approval that cannot run must not stay open",
  );
  return "refused-after-approval-is-closed";
}

async function scenarioLostSessionDoesNotUndoTheDecision() {
  const lab = createLab({ notify: () => Promise.reject(new Error("Not connected")) });
  await lab.ask();
  const answer = await silently(() => lab.decide("approve"));
  assert(answer.status === 200, describe(answer));
  assert((await lab.stored())?.status === "executed", "the outcome must be recorded");
  return "lost-session-does-not-undo-the-decision";
}

async function scenarioStoreFailureStaysPrivate() {
  const lab = createLab({
    pendingActions: {
      create: () => { throw new Error("unused"); },
      get: () => { throw new Error("connect ECONNREFUSED redis.internal:6379"); },
    },
  });
  const answer = await silently(() => lab.decide("approve"));
  assert(answer.status === 500, describe(answer));
  assert(!answer.body.error?.includes("redis.internal"), "internals must not reach the browser");
  return "store-failure-stays-private";
}

async function scenarioLearningRouteFailuresAreReadable() {
  const lab = createLab();
  const paths = ["/builder/agents/rollback", "/builder/agents/approve-infra-evolution"];
  for (const path of paths) {
    const missing = await lab.post(path, {});
    assert(missing.status === 400 && missing.body.error === "draftId is required", describe(missing));
    const unknown = await lab.post(path, { draftId: "nope", pendingId: "nope" });
    assert(unknown.status === 400 && Boolean(unknown.body.error), describe(unknown));
  }
  return "learning-route-failures-are-readable";
}

interface Answer {
  status: number;
  body: { status?: string; error?: string };
}

function createLab(options: {
  authorize?: () => boolean;
  identity?: { tenantId: string; userId: string };
  isToolAvailable?: () => boolean;
  notify?: () => Promise<unknown>;
  now?: () => Date;
  pendingActions?: PendingActionPort;
  run?: () => unknown;
} = {}) {
  const calls: unknown[] = [];
  const notified: Array<ToolConfirmationResolution & { sessionId: string; result?: unknown }> = [];
  const pendingActions = options.pendingActions ?? createInMemoryPendingActionPort({
    idFactory: () => "pending-1",
    defaultTtlMs: 60_000,
    now: options.now,
  });
  const engine = new ToolExecutionPolicyEngine({ pendingActions, authorize: options.authorize });
  const tool = followUpTool((args) => {
    calls.push(args);
    return options.run?.() ?? { scheduled: args.topic };
  });
  const handler = createFetchHandler({
    authTicketVerifier: {
      verifyTicket: () => options.identity ?? { tenantId: "tenant-a", userId: "user-a" },
    },
    builderService: { handle: async () => ({ response: null }) },
    defaultProviderId: "gemini",
    env: { ...serverEnv(), allowedOrigins: new Set([ORIGIN]) },
    learningService: {
      approveInfraEvolution: async () => ({}),
      rollback: async () => ({}),
    },
    providerCatalog: [],
    voiceService: { activeSessionCount: 0 },
    runtimePendingActions: createRuntimePendingActionApprovalService({
      pendingActions,
      toolPolicyEngine: engine,
      resolveTools: () => options.isToolAvailable?.() === false ? [] : [tool],
      notifySession: async (sessionId, resolution) => {
        notified.push({ sessionId, ...resolution });
        return options.notify?.();
      },
    }),
  });

  async function post(path: string, body?: unknown): Promise<Answer> {
    const response = await handler(
      new Request(`http://127.0.0.1:8787${path}`, {
        method: "POST",
        headers: { Origin: ORIGIN },
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
      {} as Bun.Server<WsData>,
    );
    assert(response, `${path} must answer`);
    assert(
      response.headers.get("Access-Control-Allow-Origin") === ORIGIN,
      `${path} must stay readable by the browser, even on failure`,
    );
    return { status: response.status, body: await response.json() as Answer["body"] };
  }

  return {
    calls,
    notified,
    post,
    ask: () => engine.execute({
      tool,
      args: { topic: "Contract" },
      context: { sessionId: "session-1", tenantId: "tenant-a", userId: "user-a" },
    }),
    decide: (action: "approve" | "reject") =>
      post(`/builder/runtime/pending-actions/pending-1/${action}`),
    stored: async () => pendingActions.get?.("pending-1"),
  };
}

function followUpTool(run: (args: Record<string, unknown>) => unknown): VoiceSessionTool {
  return {
    type: "function",
    name: "schedule_follow_up",
    description: "Schedule a follow-up.",
    parameters: { type: "object", properties: { topic: { type: "string" } } },
    policy: { sideEffect: "write", executionMode: "confirmation" },
    execute: async (args) => run(args),
  };
}

/** The server logs these failures on purpose; keep the test output readable. */
async function silently<T>(run: () => Promise<T>): Promise<T> {
  const { error } = console;
  console.error = () => undefined;
  try {
    return await run();
  } finally {
    console.error = error;
  }
}

function describe(answer: Answer): string {
  return `unexpected answer ${answer.status}: ${JSON.stringify(answer.body)}`;
}

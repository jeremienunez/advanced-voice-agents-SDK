import { ToolExecutionPolicyEngine, type VoiceSessionTool } from "@voiceagentsdk/core/server";
import type { PendingActionCreateInput, PendingActionPort } from "@voiceagentsdk/core/sdk";
import {
  createPendingActionPortFromEnv,
  RedisPendingActionPort,
} from "../../../server/runtime/pending-actions.js";
import { assert, assertThrows } from "../shared/assertions.js";
import { startEphemeralRedis } from "../shared/ephemeral-redis.js";

const redis = await startEphemeralRedis();
const openPorts: RedisPendingActionPort[] = [];

try {
  const results = [
    await scenarioActionSurvivesARestart(),
    await scenarioConcurrentDecisionsLandOnce(),
    await scenarioParallelRequestsRespectTheQuota(),
    await scenarioDeadlineClosesTheActionAndFreesTheQuota(),
    await scenarioLateOutcomeIsStillRecorded(),
    await scenarioApprovedToolRunsOnceAcrossServers(),
    scenarioDriverIsEnvSelected(),
    await scenarioUnreachableRedisFailsFast(),
  ];
  console.log(JSON.stringify({ status: "ok", results }, null, 2));
} finally {
  await Promise.all(openPorts.map((port) => port.close()));
  await redis.stop();
}

async function scenarioActionSurvivesARestart() {
  const before = redisPort("restart");
  const created = await before.create(followUp("session-1"));
  await before.close();

  const after = redisPort("restart");
  const restored = await after.get(created.id);
  assert(
    JSON.stringify(restored) === JSON.stringify(created),
    `a restarted server must read the same action, got ${JSON.stringify(restored)}`,
  );
  assert(await redisPort("other").get(created.id) === null, "namespaces must be isolated");
  return "action-survives-a-restart";
}

async function scenarioConcurrentDecisionsLandOnce() {
  const servers = [redisPort("race"), redisPort("race"), redisPort("race")];
  for (let round = 0; round < 20; round += 1) {
    const { id } = await servers[0].create(followUp(`session-${round}`));
    const decisions = await Promise.allSettled(
      servers.map((port, index) => {
        return port.resolve({ id, status: index === 2 ? "rejected" : "approved" });
      }),
    );
    const landed = decisions.filter((item) => item.status === "fulfilled").length;
    assert(landed === 1, `exactly one decision must land, got ${landed} in round ${round}`);
  }
  return "concurrent-decisions-land-once";
}

async function scenarioParallelRequestsRespectTheQuota() {
  const port = redisPort("quota", { maxPendingActionsPerSession: 2 });
  const attempts = await Promise.allSettled(
    Array.from({ length: 6 }, () => port.create(followUp("session-busy"))),
  );
  const created = attempts.flatMap((item) => item.status === "fulfilled" ? [item.value] : []);
  assert(created.length === 2, `the quota must hold under load, got ${created.length}`);
  await port.create(followUp("session-other"));

  await port.resolve({ id: created[0].id, status: "approved" });
  assert(await isRefused(port, "session-busy"), "an approved action still counts until it ran");
  await port.resolve({ id: created[0].id, status: "executed" });
  assert(!await isRefused(port, "session-busy"), "a finished action must free its slot");
  return "parallel-requests-respect-the-quota";
}

async function scenarioDeadlineClosesTheActionAndFreesTheQuota() {
  let now = Date.parse("2026-01-01T00:00:00.000Z");
  const port = redisPort("deadline", {
    defaultTtlMs: 60_000,
    maxPendingActionsPerSession: 1,
    now: () => new Date(now),
  });
  const { id } = await port.create(followUp("session-1"));
  now += 60_001;
  assert((await port.get(id))?.status === "expired", "a late reader must see it expired");
  const error = await errorOf(() => port.resolve({ id, status: "approved" }));
  assert(error?.includes("is expired"), `a late approval must be refused, got "${error}"`);
  assert(!await isRefused(port, "session-1"), "an expired action must free its slot");
  return "deadline-closes-the-action-and-frees-the-quota";
}

async function scenarioLateOutcomeIsStillRecorded() {
  let now = Date.parse("2026-01-01T00:00:00.000Z");
  const port = redisPort("late", { defaultTtlMs: 1_000, now: () => new Date(now) });
  const { id } = await port.create(followUp("session-1"));
  await port.resolve({ id, status: "approved" });
  now += 5_000;
  await port.get(id);
  await port.resolve({ id, status: "executed" });
  assert((await port.get(id))?.status === "executed", "what really happened must be recorded");
  return "late-outcome-is-still-recorded";
}

async function scenarioApprovedToolRunsOnceAcrossServers() {
  const first = redisPort("engine");
  const second = redisPort("engine");
  const calls: unknown[] = [];
  const tool = followUpTool(calls);
  const context = { sessionId: "session-1", tenantId: "tenant-a", userId: "user-a" };
  const asked = await new ToolExecutionPolicyEngine({ pendingActions: first })
    .execute({ tool, args: { topic: "Contract" }, context }) as { pendingActionId: string };
  const decision = { pendingActionId: asked.pendingActionId, tool, context };
  await second.resolve({ id: asked.pendingActionId, status: "approved" });

  const engine = new ToolExecutionPolicyEngine({ pendingActions: second });
  await engine.executeApprovedPendingAction(decision);
  const replay = await errorOf(() => engine.executeApprovedPendingAction(decision));
  assert(replay, "an executed action must not be replayed");
  assert(
    JSON.stringify(calls) === JSON.stringify([{ topic: "Contract" }]),
    `the tool must run once with the stored arguments, got ${JSON.stringify(calls)}`,
  );
  return "approved-tool-runs-once-across-servers";
}

function scenarioDriverIsEnvSelected() {
  const local = createPendingActionPortFromEnv({});
  const durable = createPendingActionPortFromEnv({
    AGENT_PENDING_ACTION_DRIVER: "redis",
    REDIS_URL: redis.url,
    VOICE_STARTER_MODE: "production",
  });
  assert(!(local instanceof RedisPendingActionPort), "local must stay the default");
  assert(durable instanceof RedisPendingActionPort, "production must accept the redis driver");
  const refusals: Array<[Record<string, string>, string]> = [
    [{ VOICE_STARTER_MODE: "production" }, "refused in production"],
    [{ AGENT_PENDING_ACTION_DRIVER: "redis" }, "REDIS_URL is required"],
    [{ AGENT_PENDING_ACTION_DRIVER: "rediss" }, "must be"],
    [{ AGENT_PENDING_ACTION_TTL_SECONDS: "15min" }, "positive integer"],
    [{ AGENT_PENDING_ACTION_MAX_OPEN_PER_SESSION: "0" }, "positive integer"],
  ];
  for (const [env, message] of refusals) {
    assertThrows(() => createPendingActionPortFromEnv(env), message);
  }
  return "driver-is-env-selected";
}

async function scenarioUnreachableRedisFailsFast() {
  const port = redisPort("down");
  await port.create(followUp("session-1"));
  await redis.stop();
  const startedAt = Date.now();
  const errors = await Promise.all([
    errorOf(() => port.create(followUp("session-1"))),
    errorOf(() => port.get("any")),
    errorOf(() => redisPort("down").get("any")),
  ]);
  const elapsed = Date.now() - startedAt;
  assert(errors.every(Boolean), "an unreachable store must be reported, never ignored");
  assert(elapsed < 8_000, `a voice call must not hang on the store, waited ${elapsed}ms`);
  return "unreachable-redis-fails-fast";
}

function redisPort(
  namespace: string,
  options: Partial<ConstructorParameters<typeof RedisPendingActionPort>[0]> = {},
): RedisPendingActionPort {
  const port = new RedisPendingActionPort({
    redisUrl: redis.url,
    namespace: `bdd-${namespace}`,
    defaultTtlMs: 60_000,
    maxPendingActionsPerSession: 5,
    ...options,
  });
  openPorts.push(port);
  return port;
}

function followUp(sessionId: string): PendingActionCreateInput {
  return {
    sessionId,
    tenantId: "tenant-a",
    userId: "user-a",
    toolName: "schedule_follow_up",
    arguments: { topic: "Rappeler le client" },
    metadata: { agentId: "agent-a" },
  };
}

function followUpTool(calls: unknown[]): VoiceSessionTool {
  return {
    type: "function",
    name: "schedule_follow_up",
    description: "Schedule a follow-up.",
    parameters: { type: "object", properties: { topic: { type: "string" } } },
    policy: { sideEffect: "write", executionMode: "confirmation" },
    execute: async (args) => {
      calls.push(args);
      return { status: "follow_up_scheduled" };
    },
  };
}

async function isRefused(port: PendingActionPort, sessionId: string): Promise<boolean> {
  const error = await errorOf(async () => port.create(followUp(sessionId)));
  if (error && !error.includes("maxPendingActionsPerSession")) throw new Error(error);
  return Boolean(error);
}

async function errorOf(run: () => Promise<unknown>): Promise<string | null> {
  try {
    await run();
    return null;
  } catch (error) {
    return error instanceof Error ? error.message || error.name : String(error);
  }
}

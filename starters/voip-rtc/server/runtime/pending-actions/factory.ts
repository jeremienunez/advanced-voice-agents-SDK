import { createInMemoryPendingActionPort } from "@voiceagentsdk/core/server";
import type { PendingActionPort } from "@voiceagentsdk/core/sdk";
import { starterModeFromEnv } from "../../app/starter-mode.js";
import { RedisPendingActionPort } from "./redis-port.js";
import type { PendingActionDriver } from "./types.js";

const DEFAULT_TTL_SECONDS = 900;
const DEFAULT_MAX_OPEN_PER_SESSION = 5;

type Env = Record<string, string | undefined>;

export function createPendingActionPortFromEnv(env: Env = Bun.env): PendingActionPort {
  const driver = pendingActionDriver(env);
  const limits = {
    defaultTtlMs: positiveInteger(env, "AGENT_PENDING_ACTION_TTL_SECONDS", DEFAULT_TTL_SECONDS) * 1000,
    maxPendingActionsPerSession: positiveInteger(
      env,
      "AGENT_PENDING_ACTION_MAX_OPEN_PER_SESSION",
      DEFAULT_MAX_OPEN_PER_SESSION,
    ),
  };
  if (driver === "redis") {
    return new RedisPendingActionPort({
      ...limits,
      namespace: env.AGENT_PENDING_ACTION_NAMESPACE?.trim() || undefined,
      redisUrl: requiredRedisUrl(env),
    });
  }
  if (starterModeFromEnv(env) === "production") {
    throw new Error(
      "in-memory pending actions are local-only and refused in production starter mode; " +
        "set AGENT_PENDING_ACTION_DRIVER=redis or pass an app-owned pendingActions adapter",
    );
  }
  return createInMemoryPendingActionPort(limits);
}

function pendingActionDriver(env: Env): PendingActionDriver {
  const driver = env.AGENT_PENDING_ACTION_DRIVER?.trim() || "local";
  if (driver === "local" || driver === "redis") return driver;
  throw new Error(`AGENT_PENDING_ACTION_DRIVER must be "local" or "redis", got "${driver}"`);
}

function requiredRedisUrl(env: Env): string {
  const redisUrl = env.REDIS_URL?.trim();
  if (!redisUrl) throw new Error("REDIS_URL is required for the redis pending action driver");
  return redisUrl;
}

/** Safety limits fail closed: a typo must not silently lift one. */
function positiveInteger(env: Env, name: string, fallback: number): number {
  const raw = env[name]?.trim();
  if (!raw) return fallback;
  const parsed = Number(raw);
  if (Number.isInteger(parsed) && parsed > 0) return parsed;
  throw new Error(`${name} must be a positive integer, got "${raw}"`);
}

import {
  expirePendingAction,
  resolvePendingActionRecord,
} from "@voiceagentsdk/core/server";
import type {
  PendingActionCreateInput,
  PendingActionPort,
  PendingActionRecord,
  PendingActionResolveInput,
} from "@voiceagentsdk/core/sdk";
import { createClient } from "redis";
import type { RedisPendingActionPortOptions } from "./types.js";

const DEFAULT_RETENTION_MS = 86_400_000;
const MAX_CONNECT_RETRIES = 5;
const MAX_WRITE_ATTEMPTS = 5;

type RedisConnection = {
  isOpen: boolean;
  close(): Promise<unknown>;
  connect(): Promise<unknown>;
  eval(script: string, options: { keys: string[]; arguments: string[] }): Promise<unknown>;
  get(key: string): Promise<string | null>;
  on(event: "error", listener: (error: Error) => void): unknown;
};

/** Counts the session's undecided actions and stores the new one in one step, so
    parallel tool calls cannot slip past the quota. */
const CREATE_SCRIPT = `
redis.call("ZREMRANGEBYSCORE", KEYS[2], "-inf", ARGV[1])
if redis.call("ZCARD", KEYS[2]) >= tonumber(ARGV[2]) then return 0 end
redis.call("SET", KEYS[1], ARGV[3], "PX", ARGV[4])
redis.call("ZADD", KEYS[2], ARGV[5], ARGV[6])
if redis.call("PTTL", KEYS[2]) < tonumber(ARGV[4]) then
  redis.call("PEXPIRE", KEYS[2], ARGV[4])
end
return 1
`;

/** Compare-and-set: when two people decide at once, exactly one write lands. */
const RESOLVE_SCRIPT = `
if redis.call("GET", KEYS[1]) ~= ARGV[1] then return 0 end
redis.call("SET", KEYS[1], ARGV[2], "KEEPTTL")
if ARGV[3] == "closed" then redis.call("ZREM", KEYS[2], ARGV[4]) end
return 1
`;

/** Pending actions that survive a restart and are shared by every server. */
export class RedisPendingActionPort implements PendingActionPort {
  private client?: RedisConnection;
  private connecting?: Promise<unknown>;
  private readonly namespace: string;

  constructor(private readonly options: RedisPendingActionPortOptions) {
    this.namespace = `${options.namespace ?? "agent-runtime"}:pending-action`;
  }

  async create(input: PendingActionCreateInput): Promise<PendingActionRecord> {
    const now = this.now();
    const deadline = input.expiresAt
      ? Date.parse(input.expiresAt)
      : now.getTime() + this.options.defaultTtlMs;
    if (!Number.isFinite(deadline)) throw new Error("Pending action expiresAt is not a date");
    const action: PendingActionRecord = {
      ...input,
      id: this.options.idFactory?.() ?? `pending_${crypto.randomUUID()}`,
      status: "confirmation_required",
      createdAt: now.toISOString(),
      expiresAt: new Date(deadline).toISOString(),
    };
    const limit = this.options.maxPendingActionsPerSession;
    const lifetimeMs = Math.max(0, deadline - now.getTime()) +
      (this.options.retentionMs ?? DEFAULT_RETENTION_MS);
    const created = await (await this.connection()).eval(CREATE_SCRIPT, {
      keys: [this.recordKey(action.id), this.openKey(action.sessionId)],
      arguments: [
        String(now.getTime()),
        String(limit),
        JSON.stringify(action),
        String(lifetimeMs),
        String(deadline),
        action.id,
      ],
    });
    if (created !== 1) {
      throw new Error(
        `Pending action session "${action.sessionId}" exceeded maxPendingActionsPerSession ${limit}`,
      );
    }
    return action;
  }

  async get(id: string): Promise<PendingActionRecord | null> {
    const raw = await (await this.connection()).get(this.recordKey(id));
    return raw ? expirePendingAction(parseRecord(raw), this.now()) : null;
  }

  async resolve(input: PendingActionResolveInput): Promise<PendingActionRecord> {
    const client = await this.connection();
    const key = this.recordKey(input.id);
    for (let attempt = 0; attempt < MAX_WRITE_ATTEMPTS; attempt += 1) {
      const raw = await client.get(key);
      if (!raw) throw new Error(`Unknown pending action "${input.id}"`);
      const resolved = resolvePendingActionRecord(parseRecord(raw), input, this.now());
      const written = await client.eval(RESOLVE_SCRIPT, {
        keys: [key, this.openKey(resolved.sessionId)],
        arguments: [
          raw,
          JSON.stringify(resolved),
          resolved.status === "approved" ? "open" : "closed",
          resolved.id,
        ],
      });
      if (written === 1) return resolved;
    }
    throw new Error(`Pending action "${input.id}" is being decided elsewhere`);
  }

  async close(): Promise<void> {
    if (this.client?.isOpen) await this.client.close();
  }

  private now(): Date {
    return this.options.now?.() ?? new Date();
  }

  private recordKey(id: string): string {
    return `${this.namespace}:record:${id}`;
  }

  private openKey(sessionId: string): string {
    return `${this.namespace}:open:${sessionId}`;
  }

  /** Gives up after a few seconds rather than leave a voice call hanging; the
      next call connects again. */
  private async connection(): Promise<RedisConnection> {
    if (!this.client) {
      this.client = createClient({
        url: this.options.redisUrl,
        socket: {
          connectTimeout: 2_000,
          reconnectStrategy: (retries, cause) => {
            return retries >= MAX_CONNECT_RETRIES ? cause : 50 * 2 ** retries;
          },
        },
      }) as unknown as RedisConnection;
      this.client.on("error", () => undefined);
    }
    if (!this.client.isOpen) {
      this.connecting = this.client.connect().finally(() => {
        this.connecting = undefined;
      });
    }
    await this.connecting;
    return this.client;
  }
}

function parseRecord(raw: string): PendingActionRecord {
  return JSON.parse(raw) as PendingActionRecord;
}

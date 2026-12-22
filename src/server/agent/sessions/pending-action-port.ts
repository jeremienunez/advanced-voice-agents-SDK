import type {
  PendingActionCreateInput,
  PendingActionPort,
  PendingActionRecord,
  PendingActionResolveInput,
} from "../../../sdk/types.js";
import {
  expirePendingAction,
  isPendingActionOpen,
  resolvePendingActionRecord,
} from "./pending-action-transitions.js";

export interface InMemoryPendingActionPortOptions {
  defaultTtlMs?: number;
  idFactory?: () => string;
  maxPendingActionsPerSession?: number;
  now?: () => Date;
}

export function createInMemoryPendingActionPort(
  options: InMemoryPendingActionPortOptions = {},
): PendingActionPort {
  return new InMemoryPendingActionPort(options);
}

class InMemoryPendingActionPort implements PendingActionPort {
  private readonly actions = new Map<string, PendingActionRecord>();

  constructor(private readonly options: InMemoryPendingActionPortOptions) {}

  create(input: PendingActionCreateInput): PendingActionRecord {
    const now = this.now();
    this.assertPendingQuota(input.sessionId, now);
    const action: PendingActionRecord = {
      ...input,
      arguments: { ...input.arguments },
      id: this.options.idFactory?.() ?? `pending_${crypto.randomUUID()}`,
      status: "confirmation_required",
      createdAt: now.toISOString(),
      expiresAt: input.expiresAt ?? expiresAt(now, this.options.defaultTtlMs),
    };
    this.actions.set(action.id, action);
    return action;
  }

  get(id: string): PendingActionRecord | null {
    const action = this.actions.get(id);
    return action ? expirePendingAction(action, this.now()) : null;
  }

  resolve(input: PendingActionResolveInput): PendingActionRecord {
    const stored = this.actions.get(input.id);
    if (!stored) throw new Error(`Unknown pending action "${input.id}"`);
    const resolved = resolvePendingActionRecord(stored, input, this.now());
    this.actions.set(resolved.id, resolved);
    return resolved;
  }

  private now(): Date {
    return this.options.now?.() ?? new Date();
  }

  private assertPendingQuota(sessionId: string, now: Date): void {
    const limit = this.options.maxPendingActionsPerSession;
    if (!Number.isFinite(limit) || !limit || limit < 1) return;
    const open = Array.from(this.actions.values()).filter((action) =>
      action.sessionId === sessionId &&
      isPendingActionOpen(expirePendingAction(action, now).status)
    ).length;
    if (open >= limit) {
      throw new Error(
        `Pending action session "${sessionId}" exceeded maxPendingActionsPerSession ${limit}`,
      );
    }
  }
}

function expiresAt(now: Date, ttlMs: number | undefined): string | undefined {
  if (!Number.isFinite(ttlMs) || !ttlMs || ttlMs < 1) return undefined;
  return new Date(now.getTime() + ttlMs).toISOString();
}

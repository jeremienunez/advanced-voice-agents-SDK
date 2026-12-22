import type {
  PendingActionCreateInput,
  PendingActionPort,
  PendingActionRecord,
  PendingActionResolveInput,
} from "../../../sdk/types.js";
import {
  assertPendingActionTransition,
  expirePendingAction,
  isExecutionOutcome,
  isPendingActionOpen,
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
    this.expireOpenActions(now);
    this.assertPendingQuota(input.sessionId);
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
    this.expireAction(id, this.now());
    return this.actions.get(id) ?? null;
  }

  resolve(input: PendingActionResolveInput): PendingActionRecord {
    const now = this.now();
    if (!isExecutionOutcome(input.status)) this.expireAction(input.id, now);
    const current = this.actions.get(input.id);
    if (!current) throw new Error(`Unknown pending action "${input.id}"`);
    assertPendingActionTransition(current, input.status);
    const resolved: PendingActionRecord = {
      ...current,
      status: input.status,
      reason: input.reason ?? current.reason,
      resolvedAt: now.toISOString(),
    };
    this.actions.set(resolved.id, resolved);
    return resolved;
  }

  private now(): Date {
    return this.options.now?.() ?? new Date();
  }

  private assertPendingQuota(sessionId: string): void {
    const limit = this.options.maxPendingActionsPerSession;
    if (!Number.isFinite(limit) || !limit || limit < 1) return;
    const open = Array.from(this.actions.values()).filter((action) =>
      action.sessionId === sessionId && isPendingActionOpen(action.status)
    ).length;
    if (open >= limit) {
      throw new Error(
        `Pending action session "${sessionId}" exceeded maxPendingActionsPerSession ${limit}`,
      );
    }
  }

  private expireOpenActions(now: Date): void {
    for (const id of this.actions.keys()) this.expireAction(id, now);
  }

  private expireAction(id: string, now: Date): void {
    const action = this.actions.get(id);
    if (action) this.actions.set(id, expirePendingAction(action, now));
  }
}

function expiresAt(now: Date, ttlMs: number | undefined): string | undefined {
  if (!Number.isFinite(ttlMs) || !ttlMs || ttlMs < 1) return undefined;
  return new Date(now.getTime() + ttlMs).toISOString();
}

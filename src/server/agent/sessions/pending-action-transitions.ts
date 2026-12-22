import type {
  PendingActionRecord,
  PendingActionResolveInput,
  PendingActionStatus,
} from "../../../sdk/types.js";

const NEXT_STATUSES: Record<PendingActionStatus, readonly PendingActionStatus[]> = {
  confirmation_required: ["approved", "rejected", "expired"],
  approved: ["executed", "failed", "expired"],
  rejected: [],
  expired: [],
  executed: [],
  failed: [],
};

export function isPendingActionOpen(status: PendingActionStatus): boolean {
  return NEXT_STATUSES[status].length > 0;
}

/** The action as it reads now: past its deadline, an open one is expired. */
export function expirePendingAction(
  action: PendingActionRecord,
  now: Date,
): PendingActionRecord {
  const expired = isPendingActionOpen(action.status) &&
    Boolean(action.expiresAt) &&
    Date.parse(action.expiresAt ?? "") <= now.getTime();
  return expired
    ? { ...action, status: "expired", resolvedAt: action.expiresAt }
    : action;
}

/** Single source of truth for pending-action lifecycles, for every storage
    adapter. A decision is final: an action can neither be approved twice nor
    replayed once executed. Adapters must persist the returned record atomically
    against the stored one they passed in. */
export function resolvePendingActionRecord(
  stored: PendingActionRecord,
  input: PendingActionResolveInput,
  now: Date,
): PendingActionRecord {
  /* an approved action that already ran records its outcome, however late */
  const isOutcome = input.status === "executed" || input.status === "failed";
  const current = isOutcome ? stored : expirePendingAction(stored, now);
  if (!NEXT_STATUSES[current.status].includes(input.status)) {
    throw new Error(
      current.status === "expired"
        ? `Pending action "${current.id}" is expired`
        : `Pending action "${current.id}" cannot move from ${current.status} to ${input.status}`,
    );
  }
  return {
    ...current,
    status: input.status,
    reason: input.reason ?? current.reason,
    resolvedAt: now.toISOString(),
  };
}

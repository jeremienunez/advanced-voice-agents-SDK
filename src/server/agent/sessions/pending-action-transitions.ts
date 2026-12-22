import type {
  PendingActionRecord,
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

/** Single source of truth for pending-action lifecycles. Every storage adapter
    must enforce it atomically: a decision is final, so an action can neither be
    approved twice nor replayed once executed. */
export function assertPendingActionTransition(
  current: PendingActionRecord,
  next: PendingActionStatus,
): void {
  if (NEXT_STATUSES[current.status].includes(next)) return;
  if (current.status === "expired") {
    throw new Error(`Pending action "${current.id}" is expired`);
  }
  throw new Error(
    `Pending action "${current.id}" cannot move from ${current.status} to ${next}`,
  );
}

export function isPendingActionOpen(status: PendingActionStatus): boolean {
  return NEXT_STATUSES[status].length > 0;
}

/** Applies the deadline. An approved action that already started running is
    allowed to record its outcome, whatever the clock says. */
export function expirePendingAction(
  action: PendingActionRecord,
  now: Date,
): PendingActionRecord {
  const expired = isPendingActionOpen(action.status) &&
    Boolean(action.expiresAt) &&
    Date.parse(action.expiresAt ?? "") <= now.getTime();
  return expired
    ? { ...action, status: "expired", resolvedAt: now.toISOString() }
    : action;
}

export function isExecutionOutcome(status: PendingActionStatus): boolean {
  return status === "executed" || status === "failed";
}

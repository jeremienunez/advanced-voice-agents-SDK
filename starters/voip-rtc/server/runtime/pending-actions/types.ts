export type PendingActionDriver = "local" | "redis";

export interface RedisPendingActionPortOptions {
  redisUrl: string;
  /** Isolates environments that share one Redis. */
  namespace?: string;
  /** How long a person has to decide. */
  defaultTtlMs: number;
  maxPendingActionsPerSession: number;
  /** How long a record outlives its deadline, so a late click reads "expired". */
  retentionMs?: number;
  idFactory?: () => string;
  now?: () => Date;
}

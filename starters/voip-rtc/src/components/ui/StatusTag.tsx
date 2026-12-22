import type { ReactNode } from "react";

export type StatusTone = "ready" | "idle" | "warning" | "error";

export function StatusTag({
  children,
  tone,
}: {
  children: ReactNode;
  tone: StatusTone;
}) {
  return <span className={`statusTag ${tone}`}>{children}</span>;
}

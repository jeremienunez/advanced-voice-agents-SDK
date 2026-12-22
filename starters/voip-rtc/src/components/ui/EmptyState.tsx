import type { ReactNode } from "react";

export function EmptyState({
  action,
  children,
  title,
}: {
  action?: ReactNode;
  children: ReactNode;
  title: string;
}) {
  return (
    <div className="emptyState">
      <h2>{title}</h2>
      <p>{children}</p>
      {action}
    </div>
  );
}

import type { ReactNode } from "react";
import { Icon } from "./Icon.js";

export type NoticeTone = "info" | "warning" | "error" | "success";

export function Notice({
  action,
  children,
  title,
  tone = "info",
}: {
  action?: ReactNode;
  children?: ReactNode;
  title?: string;
  tone?: NoticeTone;
}) {
  const icon = tone === "success" ? "check" : tone === "info" ? "info" : "alert";
  return (
    <div className={`notice ${tone}`} role={tone === "error" ? "alert" : "status"}>
      <Icon name={icon} />
      <div className="noticeBody">
        {title ? <strong>{title}</strong> : null}
        {children}
      </div>
      {action}
    </div>
  );
}

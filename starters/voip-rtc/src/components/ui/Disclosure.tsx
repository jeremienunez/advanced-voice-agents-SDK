import type { ReactNode } from "react";
import { Icon } from "./Icon.js";

export function Disclosure({
  aside,
  children,
  id,
  open,
  title,
}: {
  aside?: ReactNode;
  children: ReactNode;
  id?: string;
  open?: boolean;
  title: string;
}) {
  return (
    <details className="disclosure" id={id} open={open}>
      <summary>
        <Icon name="chevron" size={14} />
        {title}
        {aside ? <span className="disclosureAside">{aside}</span> : null}
      </summary>
      <div className="disclosureBody">{children}</div>
    </details>
  );
}

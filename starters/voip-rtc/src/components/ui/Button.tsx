import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Icon, type IconName } from "./Icon.js";

export type ButtonVariant = "default" | "primary" | "ghost" | "danger";

export function Button({
  children,
  className = "",
  icon,
  type = "button",
  variant = "default",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  /** Leave out with an icon and an aria-label for an icon-only button. */
  children?: ReactNode;
  icon?: IconName;
  variant?: ButtonVariant;
}) {
  const classes = [
    "btn",
    variant === "default" ? "" : variant,
    children ? "" : "iconOnly",
    className,
  ].filter(Boolean).join(" ");

  return (
    <button className={classes} type={type} {...props}>
      {icon ? <Icon name={icon} /> : null}
      {children}
    </button>
  );
}

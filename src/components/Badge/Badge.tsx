import { type ReactNode } from "react";
import styles from "./Badge.module.css";

export type BadgeVariant =
  | "confirmed"
  | "unclear"
  | "missing"
  | "verified"
  | "askFirst"
  | "askNext"
  | "canWait"
  | "count";

export interface BadgeProps {
  variant: BadgeVariant;
  children: ReactNode;
  className?: string;
}

export function Badge({ variant, children, className }: BadgeProps) {
  const cls = [styles.badge, styles[variant], className ?? ""]
    .filter(Boolean)
    .join(" ");
  return <span className={cls}>{children}</span>;
}

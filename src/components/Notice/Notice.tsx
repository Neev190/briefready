import { type ReactNode } from "react";
import styles from "./Notice.module.css";

export interface NoticeProps {
  variant: "info" | "warning" | "error" | "success";
  children: ReactNode;
  /** Use role="alert" for blocking errors that need immediate announcement. */
  alert?: boolean;
}

export function Notice({ variant, children, alert }: NoticeProps) {
  return (
    <div
      className={[styles.notice, styles[variant]].join(" ")}
      role={alert ? "alert" : undefined}
    >
      <div className={styles.content}>{children}</div>
    </div>
  );
}

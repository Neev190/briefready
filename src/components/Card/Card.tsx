import { type ReactNode, type HTMLAttributes } from "react";
import styles from "./Card.module.css";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  /** Visually elevates the card — use for selected state. */
  elevated?: boolean;
}

export function Card({ children, elevated, className, ...rest }: CardProps) {
  const cls = [styles.card, elevated ? styles.elevated : "", className ?? ""]
    .filter(Boolean)
    .join(" ");
  return (
    <div className={cls} {...rest}>
      {children}
    </div>
  );
}

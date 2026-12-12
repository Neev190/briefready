import { type KeyboardEvent } from "react";
import { Badge } from "../Badge";
import type { Finding } from "../../engine/types";
import styles from "./FindingCard.module.css";

const LABEL_TEXT: Record<string, string> = {
  confirmed: "Confirmed",
  unclear: "Unclear",
  missing: "Missing",
};

const FLAG_TEXT: Record<string, string> = {
  vague_term: "Vague term",
  hedged: "Hedged",
};

export interface FindingCardProps {
  finding: Finding;
  selected: boolean;
  onSelect: (id: string) => void;
}

export function FindingCard({ finding, selected, onSelect }: FindingCardProps) {
  function handleKey(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect(finding.id);
    }
  }

  const categoryDisplay = finding.category
    ? finding.category.replace(/_/g, " ")
    : null;

  // Status is carried by text + icon + shape (DESIGN.md §2.5): the left border
  // is solid for Confirmed, dashed for Unclear, dotted for Missing.
  const statusClass =
    finding.label === "confirmed"
      ? styles.confirmed
      : finding.label === "unclear"
        ? styles.unclear
        : styles.missing;

  return (
    <div
      className={[styles.card, statusClass, selected ? styles.selected : ""]
        .filter(Boolean)
        .join(" ")}
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      onClick={() => onSelect(finding.id)}
      onKeyDown={handleKey}
    >
      <div className={styles.header}>
        <Badge
          variant={
            finding.label === "confirmed"
              ? "confirmed"
              : finding.label === "unclear"
              ? "unclear"
              : "missing"
          }
        >
          {LABEL_TEXT[finding.label]}
        </Badge>
        {categoryDisplay && (
          <span className={styles.category}>{categoryDisplay}</span>
        )}
      </div>

      {finding.quote ? (
        <blockquote className={styles.quote}>"{finding.quote}"</blockquote>
      ) : (
        <p className={styles.nothing}>
          Nothing in the request settles this.
        </p>
      )}

      {finding.flag && (
        <span className={styles.flagNote}>
          ⚑ {FLAG_TEXT[finding.flag] ?? finding.flag}
        </span>
      )}
    </div>
  );
}

import { CheckCircle } from "lucide-react";
import { Badge } from "../Badge";
import { Icon } from "../Icon";
import styles from "./SummaryCard.module.css";

export interface SummaryCardProps {
  confirmed: number;
  unclear: number;
  missing: number;
  verifiedMessage: string;
}

export function SummaryCard({
  confirmed,
  unclear,
  missing,
  verifiedMessage,
}: SummaryCardProps) {
  return (
    <div className={styles.card} role="region" aria-label="Review summary">
      <div className={styles.counts}>
        <span className={styles.countItem}>
          <span className={styles.countNumber}>{confirmed}</span>
          <span>Confirmed</span>
        </span>
        <span className={styles.countItem}>
          <span className={styles.countNumber}>{unclear}</span>
          <span>Unclear</span>
        </span>
        <span className={styles.countItem}>
          <span className={styles.countNumber}>{missing}</span>
          <span>Missing</span>
        </span>
      </div>

      <div className={styles.verified}>
        <Badge variant="verified">
          <Icon icon={CheckCircle} size={13} />
          {verifiedMessage}
        </Badge>
      </div>
    </div>
  );
}

import { type Finding } from "../../engine/types";
import { FindingCard } from "../../components/FindingCard";
import { EmptyState } from "../../components/EmptyState";
import { DECISIONS_BY_ID } from "../../engine/rules/decisions";
import styles from "./FindingsTab.module.css";

export interface FindingsTabProps {
  findings: Finding[];
  selectedFindingId: string | null;
  onSelect: (id: string) => void;
}

export function FindingsTab({
  findings,
  selectedFindingId,
  onSelect,
}: FindingsTabProps) {
  const confirmed = findings.filter((f) => f.label === "confirmed");
  const unclear = findings.filter((f) => f.label === "unclear");

  return (
    <div className={styles.tab}>
      {confirmed.length > 0 && (
        <section aria-labelledby="confirmed-heading">
          <h2 id="confirmed-heading" className={styles.groupHeading}>
            Confirmed
          </h2>
          <ul className={styles.list}>
            {confirmed.map((f) => (
              <li key={f.id}>
                <FindingCard
                  finding={f}
                  selected={f.id === selectedFindingId}
                  onSelect={onSelect}
                />
              </li>
            ))}
          </ul>
        </section>
      )}

      {unclear.length > 0 && (
        <section aria-labelledby="unclear-heading">
          <h2 id="unclear-heading" className={styles.groupHeading}>
            Unclear
          </h2>
          <ul className={styles.list}>
            {unclear.map((f) => (
              <li key={f.id}>
                <FindingCard
                  finding={f}
                  selected={f.id === selectedFindingId}
                  onSelect={onSelect}
                />
              </li>
            ))}
          </ul>
        </section>
      )}

      {confirmed.length === 0 && unclear.length === 0 && (
        <EmptyState
          title="No stated details found"
          description="The request did not contain any recognisable project details. Use the Questions tab to send the client a full list of what you need to know."
        />
      )}

      {/* Missing section — shown inline in FindingsTab, full table in MissingTable */}
      {findings.filter((f) => f.label === "missing").length > 0 && (
        <section aria-labelledby="missing-heading" className={styles.missingSection}>
          <h2 id="missing-heading" className={styles.groupHeading}>
            Missing decisions
          </h2>
          <ul className={styles.missingList}>
            {findings
              .filter((f) => f.label === "missing")
              .map((f) => {
                const decision = DECISIONS_BY_ID[f.decision_type_id];
                return (
                  <li key={f.id} className={styles.missingItem}>
                    <span className={styles.missingLabel}>
                      {decision?.label ?? f.decision_type_id}
                    </span>
                    <span className={styles.missingWhy}>
                      {decision?.whyItMatters}
                    </span>
                  </li>
                );
              })}
          </ul>
        </section>
      )}
    </div>
  );
}

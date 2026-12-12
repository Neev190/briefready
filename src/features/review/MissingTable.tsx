import { DECISIONS } from "../../engine/rules/decisions";
import type { Finding } from "../../engine/types";
import styles from "./MissingTable.module.css";

interface MissingTableProps {
  findings: Finding[];
}

export function MissingTable({ findings }: MissingTableProps) {
  const coveredIds = new Set(
    findings
      .filter((f) => f.label !== "missing")
      .map((f) => f.decision_type_id)
  );

  return (
    <div className={styles.wrapper} role="region" aria-labelledby="missing-table-heading">
      <h3 id="missing-table-heading" className={styles.heading}>
        Standard project decisions
      </h3>
      <table className={styles.table}>
        <caption className="sr-only">
          Standard decisions with their current status
        </caption>
        <thead>
          <tr>
            <th scope="col" className={styles.th}>Decision</th>
            <th scope="col" className={styles.th}>Why it matters</th>
            <th scope="col" className={styles.th}>Status</th>
          </tr>
        </thead>
        <tbody>
          {DECISIONS.map((decision) => {
            const covered = coveredIds.has(decision.id);
            return (
              <tr key={decision.id} className={covered ? styles.rowCovered : styles.rowMissing}>
                <td className={styles.td}>{decision.label}</td>
                <td className={[styles.td, styles.why].join(" ")}>
                  {decision.whyItMatters}
                </td>
                <td className={styles.td}>
                  {covered ? (
                    <span className={styles.statusCovered}>✓ Addressed</span>
                  ) : (
                    <span className={styles.statusMissing}>Not stated</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

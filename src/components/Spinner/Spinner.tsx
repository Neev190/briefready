import styles from "./Spinner.module.css";

export function Spinner({ label = "Loading…" }: { label?: string }) {
  return (
    <span role="status" aria-label={label}>
      <span className={styles.spinner} aria-hidden="true" />
    </span>
  );
}

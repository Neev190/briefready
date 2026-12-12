import styles from "./Footer.module.css";

export function Footer() {
  return (
    <footer className={styles.footer} role="contentinfo">
      <p className={styles.honesty}>
        Labels are suggestions — check each one.
      </p>
    </footer>
  );
}

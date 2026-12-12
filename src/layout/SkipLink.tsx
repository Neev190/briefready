import styles from "./SkipLink.module.css";

/** Renders an accessible skip-to-content link as the first focusable element. */
export function SkipLink() {
  return (
    <a href="#main-content" className={styles.skipLink}>
      Skip to main content
    </a>
  );
}

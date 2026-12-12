import styles from "./Toast.module.css";

/** Lightweight toast — shows a single polite message, auto-hides via CSS. */
export function Toast({
  message,
  visible,
}: {
  message: string;
  visible: boolean;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className={[styles.toast, visible ? styles.visible : ""]
        .filter(Boolean)
        .join(" ")}
    >
      {message}
    </div>
  );
}

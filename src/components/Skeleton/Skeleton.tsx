import styles from "./Skeleton.module.css";

export function Skeleton({
  height = "1rem",
  width = "100%",
  borderRadius,
}: {
  height?: string;
  width?: string;
  borderRadius?: string;
}) {
  return (
    <span
      className={styles.skeleton}
      style={{ height, width, borderRadius: borderRadius ?? "var(--radius-sm)" }}
      aria-hidden="true"
    />
  );
}

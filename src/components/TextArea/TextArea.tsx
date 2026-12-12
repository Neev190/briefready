import { type TextareaHTMLAttributes, useId } from "react";
import { AlertCircle } from "lucide-react";
import { Icon } from "../Icon";
import styles from "./TextArea.module.css";

export interface TextAreaProps
  extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "id"> {
  label: string;
  value: string;
  error?: string | null;
  /** Static helper text shown under the field (left of the counter). */
  helper?: string;
  /** Character cap used for the counter states. Defaults to 8,000 (config). */
  maxChars?: number;
}

export function TextArea({
  label,
  value,
  error,
  helper,
  maxChars = 8000,
  className,
  ...rest
}: TextAreaProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const counterId = `${id}-counter`;
  const helperId = `${id}-helper`;

  const ratio = value.length / maxChars;
  // Counter states per DESIGN.md §5.2: warning from 90%, error at 100%+.
  const isWarn = ratio >= 0.9 && value.length <= maxChars;
  const isOver = value.length > maxChars;

  const counterStatus = isOver
    ? `Text will be cut off at ${maxChars.toLocaleString()} characters`
    : isWarn
      ? "Approaching the limit"
      : helper ?? "";

  return (
    <div className={styles.wrapper}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <textarea
        id={id}
        value={value}
        className={[
          styles.textarea,
          error ? styles.hasError : "",
          className ?? "",
        ]
          .filter(Boolean)
          .join(" ")}
        aria-describedby={
          [error ? errorId : "", counterId, helper ? helperId : ""]
            .filter(Boolean)
            .join(" ") || undefined
        }
        aria-invalid={error ? true : undefined}
        {...rest}
      />
      <div className={styles.footer}>
        <span id={helperId} className={styles.helper} aria-hidden="true">
          {counterStatus}
        </span>
        <span
          id={counterId}
          className={[
            styles.counter,
            isOver ? styles.counterOver : isWarn ? styles.counterWarn : "",
          ]
            .filter(Boolean)
            .join(" ")}
          aria-live="polite"
        >
          {value.length.toLocaleString()} / {maxChars.toLocaleString()}
        </span>
        {error && (
          <span id={errorId} className={styles.error} role="alert">
            <Icon icon={AlertCircle} size={15} />
            {error}
          </span>
        )}
      </div>
    </div>
  );
}

import {
  useRef,
  useEffect,
  type ReactNode,
  type KeyboardEvent,
} from "react";
import { X } from "lucide-react";
import { Icon } from "../Icon";
import styles from "./Modal.module.css";

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Use "alertdialog" for destructive confirmations. */
  role?: "dialog" | "alertdialog";
  children: ReactNode;
  /** Optional action buttons rendered in the footer. */
  actions?: ReactNode;
}

export function Modal({
  open,
  onClose,
  title,
  role = "dialog",
  children,
  actions,
}: ModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const headingId = `modal-heading-${title.replace(/\s+/g, "-").toLowerCase()}`;

  // Focus the dialog when it opens
  useEffect(() => {
    if (open) {
      setTimeout(() => dialogRef.current?.focus(), 0);
    }
  }, [open]);

  // Trap focus within the dialog
  function handleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    }
    if (e.key === "Tab") {
      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      if (!focusable || focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  }

  if (!open) return null;

  function handleOverlayKey(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Enter" || e.key === " " || e.key === "Escape") {
      e.preventDefault();
      onClose();
    }
  }

  return (
    <div
      className={styles.overlay}
      onClick={onClose}
      onKeyDown={handleOverlayKey}
      role="presentation"
    >
      <div
        ref={dialogRef}
        role={role}
        aria-modal="true"
        aria-labelledby={headingId}
        className={styles.dialog}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <h2 id={headingId} className={styles.heading}>
          {title}
        </h2>

        <button
          type="button"
          className={styles.closeBtn}
          onClick={onClose}
          aria-label="Close"
        >
          <Icon icon={X} size={18} />
        </button>

        <div className={styles.body}>{children}</div>

        {actions && <div className={styles.actions}>{actions}</div>}
      </div>
    </div>
  );
}

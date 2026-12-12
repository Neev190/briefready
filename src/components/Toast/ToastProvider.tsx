/**
 * ToastProvider — small toast queue (ARCHITECTURE.md §5.1: toasts get their
 * own context because they are triggered from many places).
 *
 * Success/info toasts auto-dismiss after TOAST_MS (2 s, DESIGN.md §5.1).
 * Error toasts stay until replaced or dismissed — errors are never silently
 * withdrawn (ARCHITECTURE.md §6.3).
 */

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import styles from "./Toast.module.css";

const TOAST_MS = 2000;
const MAX_VISIBLE = 3;

export type ToastVariant = "success" | "error" | "info";

interface ToastEntry {
  id: number;
  message: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  show: (message: string, variant?: ToastVariant) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastEntry[]>([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((t) => t.id !== id));
  }, []);

  const show = useCallback(
    (message: string, variant: ToastVariant = "success") => {
      const id = ++nextId.current;
      setToasts((current) => [...current, { id, message, variant }].slice(-MAX_VISIBLE));
      if (variant !== "error") {
        setTimeout(() => dismiss(id), TOAST_MS);
      }
    },
    [dismiss]
  );

  const value = useMemo(() => ({ show }), [show]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastRegion toasts={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    // Safe no-op keeps callers (engine-adjacent hooks) usable in isolation.
    return { show: () => {} };
  }
  return ctx;
}

function ToastRegion({
  toasts,
  onDismiss,
}: {
  toasts: ToastEntry[];
  onDismiss: (id: number) => void;
}) {
  if (toasts.length === 0) return null;
  return (
    <div className={styles.region} role="region" aria-label="Notifications">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className={[
            styles.toast,
            styles.visible,
            t.variant === "success"
              ? styles.success
              : t.variant === "error"
                ? styles.error
                : styles.info,
          ]
            .filter(Boolean)
            .join(" ")}
        >
          <span>{t.message}</span>
          <button
            type="button"
            className={styles.dismiss}
            aria-label="Dismiss notification"
            onClick={() => onDismiss(t.id)}
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}

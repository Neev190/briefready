import {
  useState,
  useRef,
  useCallback,
  type KeyboardEvent,
} from "react";
import styles from "./EditableField.module.css";

export interface EditableFieldProps {
  /** Current value. null renders "To be confirmed" placeholder. */
  value: string | null;
  /** Called with the new string when the user saves. */
  onChange: (value: string) => void;
  /** Accessible label for the field — used by aria-label on the display/input. */
  fieldLabel: string;
  /** Whether to render a multi-line textarea (default) or a single-line input. */
  multiline?: boolean;
}

/**
 * Inline-editable field.
 * - Click or Enter/Space to enter edit mode.
 * - Enter (single-line) or Ctrl+Enter (multiline) saves.
 * - Escape cancels without saving.
 * - Blur saves the current draft.
 */
export function EditableField({
  value,
  onChange,
  fieldLabel,
  multiline = true,
}: EditableFieldProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value ?? "");
  const inputRef = useRef<HTMLTextAreaElement & HTMLInputElement>(null);

  function startEditing() {
    setDraft(value ?? "");
    setEditing(true);
    // Focus handled by effect-free approach: React will focus on next render
    setTimeout(() => inputRef.current?.focus(), 0);
  }

  function save() {
    setEditing(false);
    if (draft.trim() !== (value ?? "")) {
      onChange(draft.trim() || "To be confirmed");
    }
  }

  function cancel() {
    setEditing(false);
    setDraft(value ?? "");
  }

  const handleDisplayKeyDown = useCallback(
    (e: KeyboardEvent<HTMLElement>) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        startEditing();
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [value]
  );

  function handleInputKeyDown(e: KeyboardEvent<HTMLTextAreaElement | HTMLInputElement>) {
    if (e.key === "Escape") {
      e.preventDefault();
      cancel();
    }
    if (!multiline && e.key === "Enter") {
      e.preventDefault();
      save();
    }
    if (multiline && e.key === "Enter" && e.ctrlKey) {
      e.preventDefault();
      save();
    }
  }

  if (editing) {
    const sharedProps = {
      ref: inputRef as React.Ref<HTMLTextAreaElement & HTMLInputElement>,
      value: draft,
      onChange: (e: React.ChangeEvent<HTMLTextAreaElement | HTMLInputElement>) =>
        setDraft(e.target.value),
      onBlur: save,
      onKeyDown: handleInputKeyDown,
      "aria-label": `Edit ${fieldLabel}`,
      className: styles.input,
    };

    return multiline ? (
      <textarea
        {...(sharedProps as React.TextareaHTMLAttributes<HTMLTextAreaElement>)}
        ref={inputRef as React.Ref<HTMLTextAreaElement>}
        rows={3}
      />
    ) : (
      <input
        {...(sharedProps as React.InputHTMLAttributes<HTMLInputElement>)}
        ref={inputRef as React.Ref<HTMLInputElement>}
        type="text"
      />
    );
  }

  const isPlaceholder = value === null || value === "" || value === "To be confirmed";

  return (
    <span
      role="button"
      tabIndex={0}
      className={[styles.display, isPlaceholder ? styles.placeholder : ""]
        .filter(Boolean)
        .join(" ")}
      onClick={startEditing}
      onKeyDown={handleDisplayKeyDown}
      aria-label={`${fieldLabel}: ${value ?? "To be confirmed"}. Click to edit.`}
    >
      {value ?? "To be confirmed"}
    </span>
  );
}

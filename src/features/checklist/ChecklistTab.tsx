import { useState, useRef } from "react";
import { X, Plus, Copy, Check } from "lucide-react";
import { Checkbox } from "../../components/Checkbox";
import { Button } from "../../components/Button";
import { Icon } from "../../components/Icon";
import { useAppState, useAppDispatch } from "../../state/AppContext";
import { useCopy } from "../../hooks/useCopy";
import { formatChecklist } from "../../engine/format";
import type { ChecklistItem } from "../../engine/types";
import styles from "./ChecklistTab.module.css";

export function ChecklistTab() {
  const state = useAppState();
  const dispatch = useAppDispatch();
  const { copied, copy } = useCopy();

  const [addText, setAddText] = useState("");
  const [undoItem, setUndoItem] = useState<ChecklistItem | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const addInputRef = useRef<HTMLInputElement>(null);

  if (!state.draft) return null;
  const { checklist } = state.draft;

  async function handleCopy() {
    await copy(formatChecklist(checklist));
  }

  function handleRemove(item: ChecklistItem) {
    dispatch({ type: "REMOVE_CHECKLIST_ITEM", payload: item.id });
    setUndoItem(item);
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    undoTimerRef.current = setTimeout(() => setUndoItem(null), 5000);
  }

  function handleUndo() {
    if (!undoItem) return;
    dispatch({ type: "UNDO_REMOVE_CHECKLIST_ITEM", payload: undoItem });
    setUndoItem(null);
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
  }

  function handleAdd() {
    const text = addText.trim();
    if (!text) return;
    dispatch({ type: "ADD_CHECKLIST_ITEM", payload: text });
    setAddText("");
    addInputRef.current?.focus();
  }

  function handleAddKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAdd();
    }
  }

  return (
    <div className={styles.tab}>
      <div className={styles.copyRow}>
        <Button variant="secondary" size="sm" onClick={handleCopy} aria-live="polite">
          {copied ? (
            <>
              <Icon icon={Check} size={15} />
              Copied
            </>
          ) : (
            <>
              <Icon icon={Copy} size={15} />
              Copy checklist
            </>
          )}
        </Button>
      </div>

      <ul className={styles.list} aria-label="Deliverables checklist">
        {checklist.map((item) => (
          <li
            key={item.id}
            className={[
              styles.item,
              item.status === "to_be_confirmed" ? styles.placeholder : "",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            <div className={styles.checkboxArea}>
              <Checkbox
                id={`checklist-${item.id}`}
                label={item.item_text}
                checked={item.is_done}
                onChange={() =>
                  dispatch({ type: "TOGGLE_CHECKLIST_ITEM", payload: item.id })
                }
              />
            </div>
            <button
              type="button"
              className={styles.removeBtn}
              onClick={() => handleRemove(item)}
              aria-label={`Remove: ${item.item_text}`}
            >
              <Icon icon={X} size={15} />
            </button>
          </li>
        ))}
      </ul>

      {undoItem && (
        <div>
          <span
            style={{
              fontFamily: "var(--font-ui)",
              fontSize: "0.875rem",
              color: "var(--color-text-muted)",
            }}
          >
            Item removed.{" "}
          </span>
          <button type="button" className={styles.undo} onClick={handleUndo}>
            Undo
          </button>
        </div>
      )}

      <div className={styles.addRow}>
        <input
          ref={addInputRef}
          type="text"
          className={styles.addInput}
          placeholder="Add an item…"
          value={addText}
          onChange={(e) => setAddText(e.target.value)}
          onKeyDown={handleAddKeyDown}
          aria-label="New checklist item text"
        />
        <Button
          variant="secondary"
          size="sm"
          onClick={handleAdd}
          disabled={!addText.trim()}
          aria-label="Add item"
        >
          <Icon icon={Plus} size={15} />
          Add
        </Button>
      </div>
    </div>
  );
}

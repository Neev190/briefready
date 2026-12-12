import { Copy, Check } from "lucide-react";
import { Button } from "../../components/Button";
import { Icon } from "../../components/Icon";
import { useCopy } from "../../hooks/useCopy";
import { useAppState, useAppDispatch } from "../../state/AppContext";
import { formatQuestions } from "../../engine/format";
import { selectedQuestionCount } from "../../state/selectors";
import styles from "./CopyBar.module.css";

export function CopyBar() {
  const state = useAppState();
  const dispatch = useAppDispatch();
  const { copied, copy } = useCopy();
  const count = selectedQuestionCount(state);

  if (!state.draft) return null;

  async function handleCopy() {
    if (!state.draft) return;
    await copy(
      formatQuestions(state.draft.questions, state.draft.greetingText)
    );
  }

  return (
    <div className={styles.bar}>
      <div className={styles.greeting}>
        <input
          type="text"
          className={styles.greetingInput}
          placeholder="Add a greeting (optional)"
          value={state.draft.greetingText}
          onChange={(e) =>
            dispatch({ type: "EDIT_GREETING", payload: e.target.value })
          }
          aria-label="Greeting text before questions"
        />
      </div>

      <span className={styles.count} aria-live="polite">
        {count} selected
      </span>

      <Button
        variant="primary"
        size="sm"
        onClick={handleCopy}
        disabled={count === 0}
        aria-live="polite"
      >
        {copied ? (
          <>
            <Icon icon={Check} size={15} />
            Copied
          </>
        ) : (
          <>
            <Icon icon={Copy} size={15} />
            Copy questions
          </>
        )}
      </Button>
    </div>
  );
}

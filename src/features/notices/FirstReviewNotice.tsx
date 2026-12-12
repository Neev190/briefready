/**
 * FirstReviewNotice — shown once per session after the first review completes.
 * Dismissed by the user clicking "Got it" (dispatches DISMISS_FIRST_NOTICE).
 * Not shown on subsequent reviews within the same session.
 * M13 — Privacy and honesty notices.
 */

import { Info } from "lucide-react";
import { Icon } from "../../components/Icon";
import { Button } from "../../components/Button";
import { useAppDispatch } from "../../state/AppContext";
import styles from "./FirstReviewNotice.module.css";

export function FirstReviewNotice() {
  const dispatch = useAppDispatch();

  function handleDismiss() {
    dispatch({ type: "DISMISS_FIRST_NOTICE" });
  }

  return (
    <div className={styles.notice} role="note" aria-label="Honesty notice">
      <Icon icon={Info} size={18} aria-hidden />
      <p className={styles.text}>
        <strong>Labels are suggestions — check each one.</strong> BriefReady
        uses pattern matching, not AI. It favours caution: when it is not sure,
        it asks rather than assumes. Review every Confirmed and Unclear finding
        against the original text before acting on it.
      </p>
      <Button
        variant="ghost"
        size="sm"
        onClick={handleDismiss}
        aria-label="Dismiss honesty notice"
      >
        Got it
      </Button>
    </div>
  );
}

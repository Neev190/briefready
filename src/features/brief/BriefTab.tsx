import { Copy, Check } from "lucide-react";
import { BriefFieldCard } from "../../components/BriefFieldCard";
import { Button } from "../../components/Button";
import { Icon } from "../../components/Icon";
import { useAppState, useAppDispatch } from "../../state/AppContext";
import { useCopy } from "../../hooks/useCopy";
import { formatBrief } from "../../engine/format";
import styles from "./BriefTab.module.css";

export function BriefTab() {
  const state = useAppState();
  const dispatch = useAppDispatch();
  const { copied, copy } = useCopy();

  if (!state.draft) return null;

  const { briefFields } = state.draft;

  async function handleCopy() {
    await copy(formatBrief(briefFields));
  }

  return (
    <div className={styles.tab}>
      <div className={styles.copyRow}>
        <Button
          variant="secondary"
          size="sm"
          onClick={handleCopy}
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
              Copy brief
            </>
          )}
        </Button>
      </div>

      <div className={styles.fields}>
        {briefFields.map((field) => (
          <BriefFieldCard
            key={field.decision_type_id}
            field={field}
            onChange={(value) =>
              dispatch({
                type: "EDIT_BRIEF_FIELD",
                payload: { decision_type_id: field.decision_type_id, value },
              })
            }
          />
        ))}
      </div>
    </div>
  );
}

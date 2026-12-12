import { QuestionCard } from "../../components/QuestionCard";
import { CopyBar } from "./CopyBar";
import { useAppState, useAppDispatch } from "../../state/AppContext";
import type { Question, QuestionPriority } from "../../engine/types";
import styles from "./QuestionsTab.module.css";

const TIER_LABELS: Record<QuestionPriority, string> = {
  ask_first: "Ask first",
  ask_next: "Ask next",
  can_wait: "Can wait",
};

const PRIORITY_ORDER: QuestionPriority[] = ["ask_first", "ask_next", "can_wait"];

function groupByPriority(questions: Question[]): Map<QuestionPriority, Question[]> {
  const map = new Map<QuestionPriority, Question[]>();
  for (const p of PRIORITY_ORDER) map.set(p, []);
  for (const q of questions) {
    map.get(q.priority)!.push(q);
  }
  return map;
}

export function QuestionsTab() {
  const state = useAppState();
  const dispatch = useAppDispatch();

  if (!state.draft) return null;

  const { questions } = state.draft;
  const tiers = groupByPriority(questions);

  return (
    <div className={styles.tab}>
      <CopyBar />

      {PRIORITY_ORDER.map((priority) => {
        const tier = tiers.get(priority) ?? [];
        if (tier.length === 0) return null;
        return (
          <section key={priority} className={styles.tier} aria-labelledby={`tier-${priority}`}>
            <h2 id={`tier-${priority}`} className={styles.tierHeading}>
              {TIER_LABELS[priority]}
            </h2>
            {tier.map((q) => (
              <QuestionCard
                key={q.id}
                question={q}
                onToggle={(id) =>
                  dispatch({ type: "TOGGLE_QUESTION", payload: id })
                }
                onEdit={(id, text) =>
                  dispatch({ type: "EDIT_QUESTION", payload: { id, question_text: text } })
                }
                onRemove={(id) =>
                  dispatch({ type: "REMOVE_QUESTION", payload: id })
                }
              />
            ))}
          </section>
        );
      })}

      {questions.length === 0 && (
        <p style={{ fontFamily: "var(--font-ui)", color: "var(--color-text-muted)" }}>
          No questions — all decisions were confirmed.
        </p>
      )}
    </div>
  );
}

import { X } from "lucide-react";
import { Badge } from "../Badge";
import { Icon } from "../Icon";
import { EditableField } from "../EditableField";
import type { Question } from "../../engine/types";
import styles from "./QuestionCard.module.css";

const PRIORITY_LABEL: Record<string, string> = {
  ask_first: "Ask first",
  ask_next: "Ask next",
  can_wait: "Can wait",
};

const PRIORITY_BADGE: Record<string, "askFirst" | "askNext" | "canWait"> = {
  ask_first: "askFirst",
  ask_next: "askNext",
  can_wait: "canWait",
};

interface QuestionCardProps {
  question: Question;
  onToggle: (id: string) => void;
  onEdit: (id: string, text: string) => void;
  onRemove: (id: string) => void;
}

export function QuestionCard({
  question,
  onToggle,
  onEdit,
  onRemove,
}: QuestionCardProps) {
  return (
    <div
      className={[
        styles.card,
        !question.is_selected ? styles.deselected : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <input
        type="checkbox"
        className={styles.checkbox}
        checked={question.is_selected}
        onChange={() => onToggle(question.id)}
        aria-label={`Include question: ${question.question_text}`}
      />

      <div className={styles.body}>
        <div className={styles.meta}>
          <Badge variant={PRIORITY_BADGE[question.priority]}>
            {PRIORITY_LABEL[question.priority]}
          </Badge>
        </div>
        <div className={styles.text}>
          <EditableField
            value={question.question_text}
            onChange={(text) => onEdit(question.id, text)}
            fieldLabel="Question"
            multiline={false}
          />
        </div>
      </div>

      <button
        type="button"
        className={styles.removeBtn}
        onClick={() => onRemove(question.id)}
        aria-label={`Remove question: ${question.question_text}`}
      >
        <Icon icon={X} size={16} />
      </button>
    </div>
  );
}

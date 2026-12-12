import { EditableField } from "../EditableField";
import type { BriefField } from "../../engine/types";
import styles from "./BriefFieldCard.module.css";

interface BriefFieldCardProps {
  field: BriefField;
  onChange: (value: string) => void;
}

export function BriefFieldCard({ field, onChange }: BriefFieldCardProps) {
  return (
    <div className={styles.card}>
      <span className={styles.label}>{field.label}</span>
      <EditableField
        value={field.value}
        onChange={onChange}
        fieldLabel={field.label}
        multiline={false}
      />
    </div>
  );
}

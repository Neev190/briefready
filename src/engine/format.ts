/**
 * format.ts — plain-text copy formatters (M12).
 *
 * Three functions: formatBrief, formatChecklist, formatQuestions.
 * All return plain text suitable for pasting into an email or document.
 *
 * Full implementation in Phase 4. These stubs are wired in Phase 2 so the
 * pipeline compiles.
 */

import type { BriefField, ChecklistItem, Question } from "./types";

/**
 * Formats the 11 brief fields as labelled sections.
 * Fields with null value are shown as "To be confirmed".
 */
export function formatBrief(fields: BriefField[]): string {
  const lines = ["PROJECT BRIEF", "=============", ""];
  for (const f of fields) {
    lines.push(`${f.label}:`);
    lines.push(f.value ?? "To be confirmed");
    lines.push("");
  }
  return lines.join("\n").trimEnd();
}

/**
 * Formats the checklist as a plain-text list with checkbox markers.
 */
export function formatChecklist(items: ChecklistItem[]): string {
  const lines = ["DELIVERABLES CHECKLIST", "======================", ""];
  for (const item of items) {
    const marker = item.is_done ? "[x]" : "[ ]";
    lines.push(`${marker} ${item.item_text}`);
  }
  return lines.join("\n").trimEnd();
}

/**
 * Formats selected questions as a numbered list, optionally preceded by a greeting.
 * Questions are ordered as they arrive (caller is responsible for priority sort).
 * Only questions with is_selected === true are included.
 */
export function formatQuestions(questions: Question[], greetingText: string): string {
  const selected = questions.filter((q) => q.is_selected);
  const lines: string[] = [];

  if (greetingText.trim()) {
    lines.push(greetingText.trim());
    lines.push("");
  }

  if (selected.length === 0) {
    lines.push("(No questions selected.)");
    return lines.join("\n");
  }

  selected.forEach((q, i) => {
    lines.push(`${i + 1}. ${q.question_text}`);
  });

  return lines.join("\n");
}

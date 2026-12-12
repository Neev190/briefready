/**
 * questions.ts — builds the prioritised client question list (M11).
 *
 * For each Unclear or Missing finding, generates one question using the
 * question bank. One question per decision topic maximum: if both an
 * Unclear and a Missing finding exist for the same decision type, only
 * one question is emitted (the Unclear one takes precedence, since it means
 * the client attempted to address it).
 *
 * Questions are sorted by priority: ask_first → ask_next → can_wait.
 */

import type { Finding, Question } from "./types";
import { QUESTION_BANK_BY_ID } from "./rules/questionBank";
import { DECISIONS } from "./rules/decisions";

const PRIORITY_ORDER = { ask_first: 0, ask_next: 1, can_wait: 2 } as const;

/**
 * Builds the prioritised question list.
 *
 * @param findings - All findings from the pipeline (confirmed + unclear + missing).
 * @param nextId   - ID generator local to the current review() call.
 * @returns Questions sorted by priority, one per decision type, all selected by default.
 */
export function buildQuestions(
  findings: Finding[],
  nextId: () => string
): Question[] {
  // Collect unclear and missing findings, one per decision type.
  // Prefer unclear over missing for the same decision type.
  const unclear = new Map<string, Finding>();
  const missing = new Map<string, Finding>();

  for (const f of findings) {
    if (f.label === "unclear") {
      // Keep only the first unclear finding per decision type.
      if (!unclear.has(f.decision_type_id)) {
        unclear.set(f.decision_type_id, f);
      }
    } else if (f.label === "missing") {
      missing.set(f.decision_type_id, f);
    }
  }

  const questions: Question[] = [];

  // Iterate in DECISIONS order to maintain stable ordering before sort.
  for (const decision of DECISIONS) {
    const source = unclear.get(decision.id) ?? missing.get(decision.id);
    if (!source) continue; // confirmed → no question needed

    const template = QUESTION_BANK_BY_ID[decision.id];
    if (!template) continue; // should not happen, but guard

    questions.push({
      id: nextId(),
      decision_type_id: decision.id,
      question_text: template.question_text,
      priority: template.priority,
      is_selected: true,
      source_finding_id: source.id,
    });
  }

  // Sort by priority tier, maintaining DECISIONS order within each tier.
  questions.sort(
    (a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]
  );

  return questions;
}

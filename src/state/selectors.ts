/**
 * state/selectors.ts — derived values computed from AppState.
 * Pure functions — no side effects, no context reads.
 */

import type { AppState } from "./types";
import type { Finding } from "../engine/types";

/** Counts of each label in the current result. */
export function labelCounts(state: AppState): {
  confirmed: number;
  unclear: number;
  missing: number;
} {
  if (!state.result) return { confirmed: 0, unclear: 0, missing: 0 };
  const findings = state.result.findings;
  return {
    confirmed: findings.filter((f: Finding) => f.label === "confirmed").length,
    unclear: findings.filter((f: Finding) => f.label === "unclear").length,
    missing: findings.filter((f: Finding) => f.label === "missing").length,
  };
}

/** Total number of quoted (non-missing) findings that passed the guard. */
export function verifiedQuoteCount(state: AppState): number {
  if (!state.result) return 0;
  return state.result.findings.filter(
    (f: Finding) => f.label !== "missing"
  ).length;
}

/** "All N quotes verified" message shown in SummaryCard. */
export function verifiedMessage(state: AppState): string {
  const n = verifiedQuoteCount(state);
  if (n === 0) return "No quotes to verify";
  return `All ${n} quote${n === 1 ? "" : "s"} verified`;
}

/** Number of selected questions in the draft. */
export function selectedQuestionCount(state: AppState): number {
  if (!state.draft) return 0;
  return state.draft.questions.filter((q) => q.is_selected).length;
}

/** Number of open (not done) checklist items. */
export function openChecklistCount(state: AppState): number {
  if (!state.draft) return 0;
  return state.draft.checklist.filter((item) => !item.is_done).length;
}

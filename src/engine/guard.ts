/**
 * guard.ts — evidence guard (M5).
 *
 * For every Confirmed and Unclear finding, assert that
 *   original.slice(start, end) === quote
 * exactly. Any finding that fails this check is dropped and counted.
 *
 * This is the enforcement mechanism for PRD goal 2:
 * "Every Confirmed and Unclear point traceable to the client's exact words,
 *  enforced by the product rather than promised."
 *
 * Missing findings have no quote/start/end, so they are passed through unchanged.
 */

import type { ClassifiedFinding } from "./types";

export interface GuardResult {
  passed: ClassifiedFinding[];
  droppedCount: number;
}

/**
 * Verifies that every quoted finding's slice matches its quote exactly.
 *
 * @param findings - Output of classify.ts (and later hedges.ts).
 * @param original - The prepared text (PreparedInput.text) the findings came from.
 * @returns GuardResult with passing findings and a count of dropped ones.
 */
export function guard(findings: ClassifiedFinding[], original: string): GuardResult {
  let droppedCount = 0;
  const passed: ClassifiedFinding[] = [];

  for (const finding of findings) {
    // Missing findings have no quote — pass them through without checking.
    if (finding.label === "missing") {
      passed.push(finding);
      continue;
    }

    // A finding should always have start/end/quote at this point, but
    // guard defensively: if any are missing, drop the finding.
    if (
      finding.quote === null ||
      finding.start === null ||
      finding.end === null
    ) {
      droppedCount++;
      continue;
    }

    // The core invariant: exact string identity.
    const slice = original.slice(finding.start, finding.end);
    if (slice === finding.quote) {
      passed.push(finding);
    } else {
      droppedCount++;
    }
  }

  return { passed, droppedCount };
}

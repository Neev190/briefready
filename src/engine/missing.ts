/**
 * missing.ts — Missing-decision detection (M7).
 *
 * Compares the surviving findings' decision_type_id codes against the full
 * 11-decision list from decisions.ts. For each decision type that has no
 * Confirmed or Unclear finding, creates a Finding with label: 'missing'.
 *
 * Missing findings have no quote, start or end (they represent something
 * the client never said, so there is nothing to quote).
 */

import type { ClassifiedFinding, Finding } from "./types";
import { DECISIONS } from "./rules/decisions";
import { makeCounter } from "../utils/ids";

/**
 * Generates Missing findings for every standard decision type that has no
 * coverage in the surviving findings.
 *
 * @param findings - The findings that passed the evidence guard.
 * @param nextId   - ID generator local to the current review() call.
 * @returns An array of Missing findings (may be empty if all 11 decisions are covered).
 */
export function buildMissingFindings(
  findings: ClassifiedFinding[],
  nextId: () => string
): Finding[] {
  // Collect the set of decision_type_ids already covered by confirmed/unclear findings.
  const covered = new Set(
    findings
      .filter((f) => f.label !== "missing")
      .map((f) => f.decision_type_id)
  );

  const missing: Finding[] = [];

  for (const decision of DECISIONS) {
    if (covered.has(decision.id)) continue;

    missing.push({
      id: nextId(),
      label: "missing",
      category: null,
      decision_type_id: decision.id,
      quote: null,
      start: null,
      end: null,
      flag: null,
    });
  }

  return missing;
}

/**
 * Convenience factory used by engine/index.ts.
 * Returns a makeCounter pre-seeded with 'm' prefix for missing finding IDs.
 */
export function makeMissingCounter(): () => string {
  return makeCounter("m");
}

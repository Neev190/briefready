/**
 * brief.ts — builds the draft brief fields from Confirmed findings (M9).
 *
 * For each of the 11 standard decision types:
 * - If a Confirmed finding exists for that decision, the brief field gets
 *   value = finding.quote and source_finding_id = finding.id.
 * - Otherwise value = null ("To be confirmed").
 *
 * No Unclear or Missing finding ever populates a brief field value.
 * This is the core "no silent assumptions" rule in code form.
 */

import type { Finding, BriefField } from "./types";
import { DECISIONS } from "./rules/decisions";

/**
 * Builds the 11 brief fields from the surviving findings.
 *
 * @param findings - All findings from the engine pipeline (confirmed + unclear + missing).
 * @returns An array of 11 BriefField objects, always in the same order as DECISIONS.
 */
export function buildBriefFields(findings: Finding[]): BriefField[] {
  return DECISIONS.map((decision) => {
    // Find the first Confirmed finding for this decision type.
    // If more than one exists (e.g. two deliverables), we take the first.
    // Phase 7 may refine this to merge multiple confirmed quotes.
    const source = findings.find(
      (f) => f.label === "confirmed" && f.decision_type_id === decision.id
    );

    return {
      decision_type_id: decision.id,
      label: decision.label,
      value: source?.quote ?? null,
      source_finding_id: source?.id ?? null,
    };
  });
}

/**
 * checklist.ts — builds the deliverables checklist (M10).
 *
 * Derives items from Confirmed deliverable, feature and scope_quantity findings.
 * Adds "To be confirmed" placeholder items for the deliverable and features
 * decision types when no Confirmed finding covers them.
 *
 * Rules:
 * - Only Confirmed findings with a non-null quote produce checklist items.
 * - Unclear and Missing findings do not produce checklist items — they become questions.
 * - Duplicate quotes (same text, different finding ID) are deduplicated.
 * - Two placeholder items are always added if deliverable or features are unconfirmed.
 */

import type { Finding, ChecklistItem } from "./types";
import { makeCounter } from "../utils/ids";

/**
 * Builds the deliverables checklist from confirmed findings.
 *
 * @param findings - All findings from the pipeline (confirmed + unclear + missing).
 * @returns ChecklistItem array.
 */
export function buildChecklist(findings: Finding[]): ChecklistItem[] {
  const nextId = makeCounter("c");
  const items: ChecklistItem[] = [];
  const seenQuotes = new Set<string>();

  for (const f of findings) {
    // Only confirmed findings with a non-null quote produce items.
    if (f.label !== "confirmed" || !f.quote) continue;

    // Only deliverable, feature and scope_quantity categories go on the checklist.
    if (
      f.category !== "deliverable" &&
      f.category !== "feature" &&
      f.category !== "scope_quantity"
    )
      continue;

    // Deduplicate by quote text to avoid listing "5-page" and "5 page" twice.
    const key = f.quote.toLowerCase().trim();
    if (seenQuotes.has(key)) continue;
    seenQuotes.add(key);

    items.push({
      id: nextId(),
      item_text: f.quote,
      status: "confirmed",
      is_done: false,
      source_finding_id: f.id,
    });
  }

  // Collect which decision types are covered by confirmed findings.
  const confirmedDecisions = new Set(
    findings
      .filter((f) => f.label === "confirmed")
      .map((f) => f.decision_type_id)
  );

  // Add placeholder for unconfirmed deliverable.
  if (!confirmedDecisions.has("deliverable")) {
    items.push({
      id: nextId(),
      item_text: "Deliverable — to be confirmed",
      status: "to_be_confirmed",
      is_done: false,
      source_finding_id: null,
    });
  }

  // Add placeholder for unconfirmed features.
  if (!confirmedDecisions.has("features")) {
    items.push({
      id: nextId(),
      item_text: "Features — to be confirmed",
      status: "to_be_confirmed",
      is_done: false,
      source_finding_id: null,
    });
  }

  return items;
}

/**
 * classify.ts — assigns Confirmed or Unclear to each extracted candidate.
 *
 * Rules:
 * - A candidate is Confirmed if its category and quote are specific enough to
 *   act on without asking a follow-up question.
 * - A candidate is Unclear if the phrase is present but ambiguous, non-specific,
 *   or requires clarification before it can go into the brief.
 *
 * hedge.ts (Phase 5) further downgrades Confirmed findings to Unclear when a
 * hedge word is nearby. classify.ts does not look at surrounding context —
 * it judges the quote itself.
 *
 * The decision_type_id assignment maps from the PatternEntry that produced the
 * candidate (via its category) to the correct DecisionTypeId. This is a
 * deliberate separation: the category is what the regex found; the decision type
 * is what the brief needs to record.
 */

import type { Candidate, ClassifiedFinding, Label, DecisionTypeId } from "./types";
import { ALL_PATTERN_ENTRIES } from "./rules/patterns";

// ---------------------------------------------------------------------------
// Category → DecisionTypeId mapping
// (duplicated from patterns.ts for a single O(1) lookup)
// ---------------------------------------------------------------------------

/** Map each category to the decision type it primarily informs. */
const CATEGORY_TO_DECISION: Record<string, DecisionTypeId> = {
  deliverable: "deliverable",
  feature: "features",
  scope_quantity: "size",
  date: "deadline",
  budget: "budget",
  responsibility: "content_owner",
  technology_constraint: "technology",
  exclusion: "features",
};

// ---------------------------------------------------------------------------
// Specificity rules per category
// A quote is Confirmed when it passes the specificity test for its category.
// Otherwise it is Unclear.
// ---------------------------------------------------------------------------

// Vague deliverable words that by themselves are not specific enough to confirm.
// "a website" is confirmed; "something digital" is not.
const VAGUE_DELIVERABLE_WORDS = new Set([
  "something",
  "stuff",
  "thing",
  "things",
  "it",
  "project",
  "work",
]);

// Checks if a scope_quantity candidate contains an actual number or specific word.
const SPECIFIC_NUMBER = /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|single)\b/i;
// Phrases that indicate hedged quantities (will also be caught by hedges.ts later).
const HEDGED_QUANTITY = /\b(?:about|around|roughly|approximately|maybe|perhaps|up\s+to)\b/i;

// A budget quote is confirmed when it has an actual currency figure.
// ₹ / INR / Rs are included so Indian-rupee budgets confirm like any other.
const HAS_CURRENCY_FIGURE = /(?:£|€|\$|₹|INR|Rs\.?|USD|GBP|EUR|AUD|CAD|pounds?|dollars?|euros?|rupees?).*\d|[\d,]+.*(?:£|€|\$|₹|INR|Rs\.?|USD|GBP|EUR|AUD|CAD|pounds?|dollars?|euros?|rupees?)/i;

// A date is confirmed when it names a specific month, year, or time delta.
const SPECIFIC_DATE = /(?:january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|oct|nov|dec|20\d{2}|\d+\s+(?:week|month|day)s?)/i;
// Vague date words (also caught by hedges.ts as vague terms).
const VAGUE_DATE = /\b(?:asap|a\.s\.a\.p\.?|as\s+soon\s+as\s+possible|urgently|immediately|right\s+away|quickly|soon)\b/i;

// ---------------------------------------------------------------------------
// Counter for deterministic IDs within one review() call.
// reset externally before each call via resetIdCounter().
// ---------------------------------------------------------------------------

let idCounter = 0;

export function resetIdCounter(): void {
  idCounter = 0;
}

function nextId(): string {
  return `f${(++idCounter).toString().padStart(4, "0")}`;
}

// ---------------------------------------------------------------------------
// Specificity test — returns the label for a given candidate
// ---------------------------------------------------------------------------

function labelFor(candidate: Candidate): Label {
  const q = candidate.quote.toLowerCase().trim();

  switch (candidate.category) {
    case "deliverable": {
      // Specific product names (website, app, logo, etc.) are confirmed.
      // Generic words are unclear.
      const words = q.split(/\s+/);
      const allVague = words.every((w) => VAGUE_DELIVERABLE_WORDS.has(w));
      return allVague ? "unclear" : "confirmed";
    }

    case "feature":
      // Named features are specific by definition — they name a function.
      return "confirmed";

    case "scope_quantity": {
      // A hedged quantity (about 5 pages) stays unclear; a plain number confirms.
      if (HEDGED_QUANTITY.test(q)) return "unclear";
      if (SPECIFIC_NUMBER.test(q)) return "confirmed";
      return "unclear";
    }

    case "date": {
      if (VAGUE_DATE.test(q)) return "unclear";
      if (SPECIFIC_DATE.test(q)) return "confirmed";
      return "unclear";
    }

    case "budget": {
      if (HAS_CURRENCY_FIGURE.test(q)) return "confirmed";
      return "unclear";
    }

    case "responsibility":
      // Responsibility statements naming a subject ("I will provide", "you write")
      // are specific enough to confirm.
      return "confirmed";

    case "technology_constraint":
      // Named technology (React, WordPress, etc.) is specific.
      return "confirmed";

    case "exclusion":
      // Explicit exclusions ("no blog", "without login") are confirmed out-of-scope.
      return "confirmed";

    default:
      return "unclear";
  }
}

// ---------------------------------------------------------------------------
// Build the category→label map from ALL_PATTERN_ENTRIES for reference
// (not used at runtime, but documents the relationship)
// ---------------------------------------------------------------------------
void ALL_PATTERN_ENTRIES; // keep import live

// ---------------------------------------------------------------------------
// Public function
// ---------------------------------------------------------------------------

/**
 * Assigns a label (confirmed / unclear) and a decision_type_id to each candidate.
 *
 * The decision_type_id comes from the pattern group that extracted the
 * candidate (Candidate.decision_type_id). CATEGORY_TO_DECISION remains as a
 * defensive fallback for candidates constructed without it (tests, future
 * callers).
 *
 * @param candidates - Candidates from extract.ts.
 * @returns ClassifiedFindings, still without flag (hedges.ts adds that).
 */
export function classify(candidates: Candidate[]): ClassifiedFinding[] {
  return candidates.map((c) => ({
    ...c,
    id: nextId(),
    label: labelFor(c),
    decision_type_id: c.decision_type_id ?? CATEGORY_TO_DECISION[c.category] ?? "deliverable",
    flag: null,
  }));
}

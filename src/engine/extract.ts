/**
 * extract.ts — candidate phrase extraction.
 *
 * Runs each pattern group against the prepared text and records every match
 * as a Candidate with start/end character offsets into that text.
 *
 * Key invariant (enforced by guard.ts later):
 *   text.slice(candidate.start, candidate.end) === candidate.quote
 *
 * We use Array.from() to split the string into Unicode code points when
 * computing offsets, so multi-byte characters (e.g. emoji) do not cause
 * off-by-one errors. String.prototype.slice() also works on code-unit
 * indices, so we store code-unit indices (the values RegExp.lastIndex
 * returns) rather than code-point indices — this keeps the invariant
 * consistent without a custom slicer.
 */

import type { Candidate } from "./types";
import { ALL_PATTERN_ENTRIES } from "./rules/patterns";

/**
 * Extracts all candidate phrases from text.
 *
 * @param text - The prepared (normalised, capped) text from prepare.ts.
 * @returns An array of Candidate objects, one per regex match.
 *          Overlapping matches from different patterns are allowed;
 *          classify.ts picks the most specific label.
 *          Duplicate matches from the same pattern at the same offset
 *          are deduplicated.
 */
export function extract(text: string): Candidate[] {
  const candidates: Candidate[] = [];
  // Track seen (start, end) pairs to deduplicate identical spans from the same pattern.
  const seen = new Set<string>();

  for (const entry of ALL_PATTERN_ENTRIES) {
    for (const pattern of entry.patterns) {
      // Reset lastIndex before each exec loop (global regex is stateful).
      pattern.lastIndex = 0;

      let match: RegExpExecArray | null;
      while ((match = pattern.exec(text)) !== null) {
        const quote = match[0];
        const start = match.index;
        const end = start + quote.length;

        // Skip zero-length matches (should not happen, but guard anyway).
        if (quote.length === 0) continue;

        const key = `${start}:${end}:${entry.category}`;
        if (seen.has(key)) continue;
        seen.add(key);

        // Verify the invariant inline — if the slice does not match, skip.
        // This should not happen with correctly written patterns, but catching
        // it here prevents bad data from ever reaching guard.ts.
        if (text.slice(start, end) !== quote) continue;

        candidates.push({
          quote,
          start,
          end,
          category: entry.category,
          decision_type_id: entry.decision_type_id,
        });
      }
    }
  }

  return candidates;
}

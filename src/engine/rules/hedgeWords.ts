/**
 * hedgeWords.ts — words and phrases that signal uncertainty or approximation.
 *
 * When a hedge word appears within HEDGE_PROXIMITY_WORDS of a confirmed finding's
 * quote, hedges.ts downgrades the finding to Unclear and sets flag: 'hedged'.
 *
 * Rules for adding a hedge:
 * - It must introduce genuine uncertainty about the stated value.
 * - Short-range hedges (adjacent words): "about £500", "around 5 pages".
 * - Sentence-level hedges (anywhere in the sentence): "maybe", "perhaps", "I think".
 */

// Short-range hedge words — typically appear directly before the value
export const HEDGE_WORDS_CLOSE: readonly string[] = [
  "about",
  "around",
  "roughly",
  "approximately",
  "circa",
  "nearly",
  "almost",
  "up to",
  "at most",
  "at least",
  "or so",
  "ish",
  // Approximation hedges added in Phase 7 fixture expansion
  "approx",
  "estimated",
  "somewhere around",
  "ballpark",
  "tbc",
  "to be confirmed",
];

// Sentence-level hedge words — anywhere in the same sentence downgrades.
// Deliberately excludes "should/could/would": polite requirement phrasing
// ("the site should have a contact form") is a requirement, not uncertainty.
export const HEDGE_WORDS_SENTENCE: readonly string[] = [
  "maybe",
  "perhaps",
  "possibly",
  "probably",
  "i think",
  "i guess",
  "i suppose",
  "i believe",
  "not sure",
  "unsure",
  "uncertain",
  "might",
  "hoping",
  "ideally",
  "if possible",
  "if needed",
  "something like",
  "kind of",
  "sort of",
  "more or less",
  "not exactly",
  "not quite",
];

/** Combined set for proximity matching. */
export const ALL_HEDGE_WORDS: readonly string[] = [
  ...HEDGE_WORDS_CLOSE,
  ...HEDGE_WORDS_SENTENCE,
];

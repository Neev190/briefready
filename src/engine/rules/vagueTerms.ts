/**
 * vagueTerms.ts — words and phrases that make a requirement vague by themselves.
 *
 * A finding whose quote contains one of these terms is flagged 'vague_term'
 * and downgraded to Unclear by hedges.ts. The standalone scan also creates an
 * Unclear finding for each occurrence, so every entry must be a word a client
 * actually uses as a non-specific REQUIREMENT descriptor — a finding card that
 * says only "some" or "many" is noise, not evidence.
 *
 * Rules for adding a term:
 * - It must be commonly used in client requests as a non-specific descriptor.
 * - It must not carry objective meaning on its own (unlike "5 pages" or "£2,000").
 * - Pure quantifier fillers ("some", "many", "various") are NOT listed: they
 *   describe nothing about the project and only generate single-word noise.
 * - Each entry is a lowercase string; matching is case-insensitive.
 */

// Requirement descriptors — vague on their own
export const VAGUE_TERMS: readonly string[] = [
  // Aesthetic / design direction
  "modern",
  "clean",
  "simple",
  "minimal",
  "minimalist",
  "professional",
  "sleek",
  "elegant",
  "nice",
  "beautiful",
  "stylish",
  "attractive",
  "neat",
  "slick",
  "fresh",
  "trendy",
  // Quality / appeal (added in Phase 7 fixture expansion)
  "user-friendly",
  "eye-catching",
  "cutting-edge",
  "state-of-the-art",
  "seamless",
  "high-quality",
  "top-quality",
  "premium",
  "engaging",
  // Effort / scope descriptors — kept because clients use them as the whole
  // size statement ("something basic", "a standard site")
  "basic",
  "standard",
  "advanced",
  // Time vague terms (deadline-related)
  "asap",
  "quickly",
  "fast",
  "soon",
  "urgently",
  "immediately",
  "right away",
  "as soon as possible",
];

/** Set for O(1) lookup. */
export const VAGUE_TERM_SET = new Set(VAGUE_TERMS.map((t) => t.toLowerCase()));

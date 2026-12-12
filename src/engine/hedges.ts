/**
 * hedges.ts — vague-term and hedge flagging (M6).
 *
 * Two jobs:
 *
 * 1. VAGUE TERM SCAN: scan the full prepared text for standalone vague terms
 *    (from vagueTerms.ts). For each match, create a new ClassifiedFinding with
 *    label='unclear', flag='vague_term'. These represent phrases the client used
 *    that look like requirements but mean nothing specific.
 *
 * 2. HEDGE DOWNGRADE: for each existing Confirmed finding, check if a hedge word
 *    (from hedgeWords.ts) appears within HEDGE_PROXIMITY_WORDS of its span.
 *    If so, downgrade to Unclear and set flag='hedged'.
 *
 * Rules:
 * - Confirmed findings may never carry a flag after this step.
 * - Missing findings are passed through unchanged.
 * - Vague-term findings are created with the nearest decision type derived
 *   from the surrounding context (defaults to 'design_direction').
 */

import type { ClassifiedFinding, DecisionTypeId } from "./types";
import { VAGUE_TERMS } from "./rules/vagueTerms";
import { ALL_HEDGE_WORDS } from "./rules/hedgeWords";

const HEDGE_PROXIMITY_WORDS = 6;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Return the character range of the sentence containing [start, end).
 * Sentences end at ., ?, !, ; or a newline. Clamped to the text bounds.
 */
function sentenceBounds(text: string, start: number, end: number): { s: number; e: number } {
  let s = start;
  while (s > 0 && !/[.?!;\n]/.test(text[s - 1])) s--;
  let e = end;
  while (e < text.length && !/[.?!;\n]/.test(text[e])) e++;
  return { s, e };
}

/**
 * Full text a hedge check runs over: the quote itself plus a ±6-word window
 * inside the SAME sentence. Scoping to the sentence is deliberate — fixture
 * review showed that a plain ±80-character window let "Around 8 screens"
 * downgrade the budget and deadline findings of neighbouring sentences.
 * Cross-sentence hedges must not downgrade unrelated findings.
 */
function hedgeWindow(text: string, start: number, end: number, quote: string): string {
  const { s, e } = sentenceBounds(text, start, end);
  const sentence = text.slice(s, e);

  // Position of the quote inside its sentence, then a word-bounded window.
  const rel = start - s;
  const left = sentence.slice(Math.max(0, rel - 80), rel);
  const right = sentence.slice(
    rel + quote.length,
    Math.min(sentence.length, rel + quote.length + 80)
  );
  const leftWords = left.split(/\s+/).slice(-HEDGE_PROXIMITY_WORDS).join(" ");
  const rightWords = right.split(/\s+/).slice(0, HEDGE_PROXIMITY_WORDS).join(" ");
  return `${leftWords} ${quote.toLowerCase()} ${rightWords}`;
}

function hasHedgeNearby(near: string): boolean {
  for (const hedge of ALL_HEDGE_WORDS) {
    const escaped = hedge.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`\\b${escaped}\\b`, "i").test(near)) return true;
  }
  return false;
}

// ---------------------------------------------------------------------------
// Vague-term extraction
// ---------------------------------------------------------------------------

/**
 * Map vague terms to their most relevant decision type.
 * This drives the question that gets generated for a vague finding.
 */
const VAGUE_TERM_DECISION: Record<string, DecisionTypeId> = {
  // Design quality terms → design_direction
  modern: "design_direction",
  clean: "design_direction",
  simple: "design_direction",
  minimal: "design_direction",
  minimalist: "design_direction",
  professional: "design_direction",
  sleek: "design_direction",
  elegant: "design_direction",
  nice: "design_direction",
  beautiful: "design_direction",
  stylish: "design_direction",
  fresh: "design_direction",
  trendy: "design_direction",
  attractive: "design_direction",
  neat: "design_direction",
  slick: "design_direction",
  // Time vague → deadline
  asap: "deadline",
  quickly: "deadline",
  fast: "deadline",
  soon: "deadline",
  urgently: "deadline",
  immediately: "deadline",
  "right away": "deadline",
  "as soon as possible": "deadline",
  // Scope/effort vague → size
  basic: "size",
  small: "size",
  big: "size",
  large: "size",
  complex: "size",
  advanced: "size",
  full: "size",
  complete: "size",
  comprehensive: "size",
  standard: "size",
  normal: "size",
  regular: "size",
  typical: "size",
};

function decisionForVagueTerm(term: string): DecisionTypeId {
  return VAGUE_TERM_DECISION[term.toLowerCase()] ?? "design_direction";
}

/** Category for vague-term findings — visual quality terms map to deliverable. */
function categoryForVagueTerm(term: string): ClassifiedFinding["category"] {
  const lower = term.toLowerCase();
  if (VAGUE_TERM_DECISION[lower] === "deadline") return "date";
  if (VAGUE_TERM_DECISION[lower] === "size") return "scope_quantity";
  return "deliverable";
}

/**
 * Scan text for standalone vague terms and create Unclear findings for each.
 * Uses word-boundary matching, case-insensitive.
 */
function extractVagueTermFindings(
  text: string,
  existingSpans: Set<string>,
  nextId: () => string
): ClassifiedFinding[] {
  const results: ClassifiedFinding[] = [];

  for (const term of VAGUE_TERMS) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const pattern = new RegExp(`\\b${escaped}\\b`, "gi");

    let match: RegExpExecArray | null;
    while ((match = pattern.exec(text)) !== null) {
      const quote = match[0];
      const start = match.index;
      const end = start + quote.length;

      // Skip if this exact span was already extracted by another pattern
      const spanKey = `${start}:${end}`;
      if (existingSpans.has(spanKey)) continue;
      existingSpans.add(spanKey);

      // Verify slice invariant
      if (text.slice(start, end) !== quote) continue;

      results.push({
        id: nextId(),
        label: "unclear",
        category: categoryForVagueTerm(term),
        decision_type_id: decisionForVagueTerm(term),
        quote,
        start,
        end,
        flag: "vague_term",
      });
    }
  }

  return results;
}

// ---------------------------------------------------------------------------
// Public function
// ---------------------------------------------------------------------------

/**
 * Applies vague-term extraction and hedge downgrading.
 *
 * @param findings - Output of classify.ts.
 * @param text     - The prepared text from prepare.ts.
 * @param nextId   - ID generator local to the current review() call.
 * @returns Findings array with new vague-term findings added and hedged
 *          findings downgraded to Unclear.
 */
export function applyHedges(
  findings: ClassifiedFinding[],
  text: string,
  nextId: () => string
): ClassifiedFinding[] {
  // Build a set of existing (start:end) spans so we don't double-count.
  const existingSpans = new Set<string>(
    findings
      .filter((f) => f.start !== null && f.end !== null)
      .map((f) => `${f.start}:${f.end}`)
  );

  // 1. Extract standalone vague terms as new Unclear findings.
  const vagueFindings = extractVagueTermFindings(text, existingSpans, nextId);

  // 2. Downgrade existing Confirmed findings that are hedged.
  const processedExisting = findings.map((finding) => {
    if (finding.label !== "confirmed" || finding.start === null || finding.end === null) {
      return finding;
    }
    const nearby = hedgeWindow(text, finding.start, finding.end, finding.quote);
    if (hasHedgeNearby(nearby)) {
      return { ...finding, label: "unclear" as const, flag: "hedged" as const };
    }
    return finding;
  });

  return [...processedExisting, ...vagueFindings];
}

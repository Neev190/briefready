/**
 * Core types for the BriefReady review engine.
 * All types are plain data — no DOM, no React, no network.
 * See ARCHITECTURE.md §3 for the canonical description of each type.
 */

// ---------------------------------------------------------------------------
// Vocabulary
// ---------------------------------------------------------------------------

/**
 * The three labels a finding can carry.
 * - confirmed:  client stated it clearly; quote is specific and unhedged.
 * - unclear:    phrase is present but vague, hedged, or ambiguous.
 * - missing:    standard decision type the client never mentioned at all.
 */
export type Label = "confirmed" | "unclear" | "missing";

/**
 * The eight categories that extraction patterns operate on.
 * Maps to src/engine/rules/patterns.ts.
 */
export type Category =
  | "deliverable"
  | "feature"
  | "scope_quantity"
  | "date"
  | "budget"
  | "responsibility"
  | "technology_constraint"
  | "exclusion";

/**
 * Optional qualifier on an unclear or missing finding.
 * - vague_term:  the quote contains a word from vagueTerms.ts
 * - hedged:      a hedge word from hedgeWords.ts is within the proximity window
 * Missing findings never carry a flag (they have no quote to flag).
 * Confirmed findings never carry a flag (a flag downgrades them to unclear).
 */
export type Flag = "vague_term" | "hedged";

/**
 * The eleven standard decision types every project needs.
 * Maps to src/engine/rules/decisions.ts.
 */
export type DecisionTypeId =
  | "deliverable"
  | "size"
  | "features"
  | "deadline"
  | "budget"
  | "content_owner"
  | "design_direction"
  | "technology"
  | "hosting"
  | "revisions"
  | "definition_of_done";

// ---------------------------------------------------------------------------
// Engine internal types (not exported to UI)
// ---------------------------------------------------------------------------

/** Character-offset range in the original (prepared) text. */
export interface Span {
  start: number;
  end: number;
}

/**
 * A candidate phrase found by extract.ts.
 * Before classify.ts has assigned a label, it only has a category and a quote.
 * decision_type_id comes from the pattern group that produced the candidate,
 * so one category can inform different decisions (e.g. technology_constraint
 * findings can settle either "technology" or "hosting").
 */
export interface Candidate extends Span {
  quote: string;
  category: Category;
  decision_type_id: DecisionTypeId;
}

/**
 * A candidate after classify.ts has assigned a label.
 * flag may be set by hedges.ts (Phase 5) after classification.
 */
export interface ClassifiedFinding extends Candidate {
  id: string;
  label: Label;
  decision_type_id: DecisionTypeId;
  flag: Flag | null;
}

// ---------------------------------------------------------------------------
// Public engine output types
// ---------------------------------------------------------------------------

/**
 * A single finding in the final ReviewResult.
 * Missing findings have no quote, start or end.
 */
export interface Finding {
  id: string;
  label: Label;
  category: Category | null;      // null for missing findings
  decision_type_id: DecisionTypeId;
  quote: string | null;           // null for missing findings
  start: number | null;           // null for missing findings
  end: number | null;             // null for missing findings
  flag: Flag | null;              // null for confirmed findings and missing findings
}

/**
 * One field in the draft brief.
 * value is the client's confirmed quote, or null ("To be confirmed").
 * source_finding_id links back to the Confirmed finding it came from.
 */
export interface BriefField {
  decision_type_id: DecisionTypeId;
  label: string;             // human-readable label, e.g. "Deliverable"
  value: string | null;
  source_finding_id: string | null;
}

/**
 * One row in the deliverables checklist.
 * status mirrors the finding label it was derived from.
 */
export interface ChecklistItem {
  id: string;
  item_text: string;
  status: "confirmed" | "to_be_confirmed";
  is_done: boolean;
  source_finding_id: string | null;
}

/** Priority tier for a client question. */
export type QuestionPriority = "ask_first" | "ask_next" | "can_wait";

/** One entry in the prioritised client questions list. */
export interface Question {
  id: string;
  decision_type_id: DecisionTypeId;
  question_text: string;
  priority: QuestionPriority;
  is_selected: boolean;
  source_finding_id: string | null;  // the Unclear/Missing finding that generated it
}

/**
 * The full output of engine/index.ts review().
 * This is the immutable engine result stored in state.result.
 */
export interface ReviewResult {
  findings: Finding[];
  briefFields: BriefField[];
  checklist: ChecklistItem[];
  questions: Question[];
  droppedCount: number;    // findings the guard dropped due to quote mismatch
  truncatedAt: number | null;  // character offset where input was cut, or null
}

// ---------------------------------------------------------------------------
// Wrapper returned by review() — never throws across the boundary
// ---------------------------------------------------------------------------

export type ReviewOutcome =
  | { ok: true; result: ReviewResult }
  | { ok: false; error: string };

/**
 * engine/index.ts — the single public entry point for the review engine.
 *
 * review(text) is the only function the UI should call.
 * It orchestrates the full pipeline and never throws across the boundary:
 * it always returns a ReviewOutcome ({ ok: true, result } | { ok: false, error }).
 *
 * Pipeline:
 *   prepare → extract → classify → guard → missing → brief → checklist → questions
 *
 * hedges.ts (Phase 5) will be inserted between classify and guard.
 *
 * The engine has zero imports from components/, features/, state/, or hooks/.
 * This keeps it testable in Node and reusable in a future Web Worker.
 */

import { MIN_INPUT_CHARS } from "../config";
import type { Finding, ReviewOutcome, ReviewResult } from "./types";
import { prepare } from "./prepare";
import { extract } from "./extract";
import { classify, resetIdCounter } from "./classify";
import { applyHedges } from "./hedges";
import { guard } from "./guard";
import { buildMissingFindings } from "./missing";
import { buildBriefFields } from "./brief";
import { buildChecklist } from "./checklist";
import { buildQuestions } from "./questions";
import { makeCounter } from "../utils/ids";

/**
 * Run the full review pipeline on the user's pasted text.
 *
 * @param rawText - The text exactly as the user entered it.
 * @returns ReviewOutcome — never throws.
 */
export function review(rawText: string): ReviewOutcome {
  try {
    // -----------------------------------------------------------------------
    // 1. Validate minimum length before spending time on the pipeline.
    // -----------------------------------------------------------------------
    if (!rawText || rawText.trim().length === 0) {
      return { ok: false, error: "empty" };
    }
    if (rawText.trim().length < MIN_INPUT_CHARS) {
      return { ok: false, error: "tooShort" };
    }

    // -----------------------------------------------------------------------
    // 2. Prepare — normalise and cap the input.
    // -----------------------------------------------------------------------
    const prepared = prepare(rawText);

    // -----------------------------------------------------------------------
    // 3. Extract — find candidate phrases with start/end offsets.
    // -----------------------------------------------------------------------
    const candidates = extract(prepared.text);

    // -----------------------------------------------------------------------
    // 4. Classify — assign Confirmed / Unclear and decision_type_id.
    //    Reset the ID counter so results are reproducible per call.
    // -----------------------------------------------------------------------
    resetIdCounter();
    const classified = classify(candidates);

    // -----------------------------------------------------------------------
    // 5. Hedges — extract standalone vague terms as Unclear findings and
    //    downgrade Confirmed findings that are surrounded by hedge words.
    // -----------------------------------------------------------------------
    const hedgeNextId = makeCounter("h");
    const hedged = applyHedges(classified, prepared.text, hedgeNextId);

    // -----------------------------------------------------------------------
    // 6. Guard — drop any finding whose quote does not match the exact slice.
    // -----------------------------------------------------------------------
    const { passed, droppedCount } = guard(hedged, prepared.text);

    // -----------------------------------------------------------------------
    // 7. Missing — create Missing findings for uncovered decision types.
    //    Use a separate counter so IDs do not collide with classified findings.
    // -----------------------------------------------------------------------
    const missingNextId = makeCounter("m");
    const missingFindings = buildMissingFindings(passed, missingNextId);

    // -----------------------------------------------------------------------
    // 8. Merge all findings into a single array for downstream steps.
    //    Convert ClassifiedFinding → Finding (they share the same shape).
    // -----------------------------------------------------------------------
    const allFindings: Finding[] = [
      ...passed.map((f) => ({
        id: f.id,
        label: f.label,
        category: f.category,
        decision_type_id: f.decision_type_id,
        quote: f.quote,
        start: f.start,
        end: f.end,
        flag: f.flag,
      })),
      ...missingFindings,
    ];

    // -----------------------------------------------------------------------
    // 9. Derive brief fields, checklist, and questions.
    // -----------------------------------------------------------------------
    const briefFields = buildBriefFields(allFindings);
    const checklist = buildChecklist(allFindings);
    const questionNextId = makeCounter("q");
    const questions = buildQuestions(allFindings, questionNextId);

    // -----------------------------------------------------------------------
    // 10. Assemble and return the ReviewResult.
    // -----------------------------------------------------------------------
    const result: ReviewResult = {
      findings: allFindings,
      briefFields,
      checklist,
      questions,
      droppedCount,
      truncatedAt: prepared.truncatedAt,
    };

    return { ok: true, result };
  } catch (err) {
    // Surface any unexpected error as a safe string — never re-throw.
    const message =
      err instanceof Error ? err.message : "An unexpected error occurred.";
    return { ok: false, error: message };
  }
}

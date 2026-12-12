import { describe, it, expect } from "vitest";
import { review } from "../../src/engine/index";

const PRIORITY_ORDER = { ask_first: 0, ask_next: 1, can_wait: 2 } as const;

describe("questions", () => {
  it("produces no more than one question per decision type", () => {
    const outcome = review(
      "I am thinking maybe I need a website of some kind, something modern."
    );
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    const ids = outcome.result.questions.map((q) => q.decision_type_id);
    const unique = new Set(ids);
    expect(unique.size).toBe(ids.length);
  });

  it("questions are sorted ask_first → ask_next → can_wait", () => {
    const outcome = review(
      "I need a website for my bakery. Budget is £2,000."
    );
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    const priorities = outcome.result.questions.map((q) => q.priority);
    for (let i = 1; i < priorities.length; i++) {
      expect(PRIORITY_ORDER[priorities[i]]).toBeGreaterThanOrEqual(
        PRIORITY_ORDER[priorities[i - 1]]
      );
    }
  });

  it("all questions are selected by default", () => {
    const outcome = review(
      "I need a 5-page website for my bakery done by end of February."
    );
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    for (const q of outcome.result.questions) {
      expect(q.is_selected).toBe(true);
    }
  });

  it("no question is generated for a decision that is confirmed", () => {
    // Budget is confirmed → no budget question
    const outcome = review(
      "I need a 5-page website for my bakery. Budget is £2,000. Done by end of February."
    );
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    const budgetQ = outcome.result.questions.find(
      (q) => q.decision_type_id === "budget"
    );
    expect(budgetQ).toBeUndefined();
  });

  it("generates a question for each unclear or missing decision", () => {
    // A request with no recognisable details → all 11 questions
    const outcome = review(
      "Hello, I would like to discuss a potential project. Please contact me when convenient."
    );
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    // Should have questions for most/all 11 decisions
    expect(outcome.result.questions.length).toBeGreaterThanOrEqual(10);
  });

  it("each question has a non-empty question_text", () => {
    const outcome = review(
      "I need a website for my bakery done by end of February."
    );
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    for (const q of outcome.result.questions) {
      expect(q.question_text.trim().length).toBeGreaterThan(0);
    }
  });
});

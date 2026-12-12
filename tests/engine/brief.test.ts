import { describe, it, expect } from "vitest";
import { review } from "../../src/engine/index";
import { DECISIONS } from "../../src/engine/rules/decisions";

describe("brief fields", () => {
  it("always produces exactly 11 brief fields", () => {
    const outcome = review(
      "I need a 5-page website for my bakery. Budget is £2,000."
    );
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    expect(outcome.result.briefFields).toHaveLength(11);
  });

  it("brief fields are in DECISIONS order", () => {
    const outcome = review(
      "I need a 5-page website for my bakery. Budget is £2,000."
    );
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    const ids = outcome.result.briefFields.map((f) => f.decision_type_id);
    const decisionIds = DECISIONS.map((d) => d.id);
    expect(ids).toEqual(decisionIds);
  });

  it("no brief field has a non-null value without a Confirmed source finding", () => {
    const outcome = review(
      "I need a 5-page website for my bakery. Budget is £2,000. " +
      "Done by end of February. I will provide photos. We prefer WordPress."
    );
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    const { briefFields, findings } = outcome.result;
    for (const field of briefFields) {
      if (field.value !== null) {
        const source = findings.find(
          (f) =>
            f.id === field.source_finding_id &&
            f.label === "confirmed"
        );
        expect(source).toBeDefined();
        expect(source?.quote).toBe(field.value);
      }
    }
  });

  it("unconfirmed fields have null value", () => {
    // A request with no budget — the budget field should be null
    const outcome = review(
      "I need a 5-page website for my bakery done by end of February."
    );
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    const budgetField = outcome.result.briefFields.find(
      (f) => f.decision_type_id === "budget"
    );
    expect(budgetField?.value).toBeNull();
  });

  it("confirmed fields show the client's exact quote", () => {
    const outcome = review(
      "I need a website for my bakery. Budget is £2,000. Done by end of March."
    );
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    const budgetField = outcome.result.briefFields.find(
      (f) => f.decision_type_id === "budget"
    );
    expect(budgetField?.value).not.toBeNull();
    // The value must be a substring of the original input
    const normalised = "I need a website for my bakery. Budget is £2,000. Done by end of March.";
    expect(normalised).toContain(budgetField!.value!);
  });
});

import { describe, it, expect } from "vitest";
import { review } from "../../src/engine/index";

describe("checklist", () => {
  it("produces confirmed items from confirmed deliverable/feature/scope findings", () => {
    const outcome = review(
      "I need a 5-page website for my bakery. It needs a contact form and a gallery."
    );
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    const confirmed = outcome.result.checklist.filter(
      (item) => item.status === "confirmed"
    );
    expect(confirmed.length).toBeGreaterThan(0);
    // Every confirmed item must have a source_finding_id
    for (const item of confirmed) {
      expect(item.source_finding_id).not.toBeNull();
    }
  });

  it("produces to_be_confirmed items when deliverable or features are unconfirmed", () => {
    // A request with no deliverable or feature findings
    const outcome = review(
      "I need something done by end of March. Budget is £2,000."
    );
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    const placeholders = outcome.result.checklist.filter(
      (item) => item.status === "to_be_confirmed"
    );
    // At least deliverable and features should be to_be_confirmed
    expect(placeholders.length).toBeGreaterThanOrEqual(1);
    for (const item of placeholders) {
      expect(item.source_finding_id).toBeNull();
    }
  });

  it("every confirmed checklist item's text is a substring of the original", () => {
    const request = "I need a 5-page website for my bakery with a contact form.";
    const outcome = review(request);
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    const confirmed = outcome.result.checklist.filter(
      (item) => item.status === "confirmed"
    );
    const normalised = request.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    for (const item of confirmed) {
      expect(normalised.toLowerCase()).toContain(item.item_text.toLowerCase());
    }
  });

  it("checklist items start with is_done: false", () => {
    const outcome = review(
      "I need a 5-page website for my bakery. It needs a contact form."
    );
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    for (const item of outcome.result.checklist) {
      expect(item.is_done).toBe(false);
    }
  });

  it("does not duplicate the same quote in the checklist", () => {
    const outcome = review(
      "I need a 5-page website for my bakery. The website needs a contact form."
    );
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    const texts = outcome.result.checklist.map((i) => i.item_text.toLowerCase());
    const unique = new Set(texts);
    expect(unique.size).toBe(texts.length);
  });
});

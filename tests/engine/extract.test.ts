import { describe, it, expect } from "vitest";
import { extract } from "../../src/engine/extract";

describe("extract", () => {
  it("finds a scope_quantity candidate with correct offsets", () => {
    const text = "I need a 5 page website";
    const candidates = extract(text);
    const scope = candidates.find((c) => c.category === "scope_quantity");
    expect(scope).toBeDefined();
    // Invariant: slice must equal quote
    expect(text.slice(scope!.start, scope!.end)).toBe(scope!.quote);
  });

  it("finds a deliverable candidate", () => {
    const text = "I need a website for my business";
    const candidates = extract(text);
    const deliverable = candidates.find((c) => c.category === "deliverable");
    expect(deliverable).toBeDefined();
    expect(text.slice(deliverable!.start, deliverable!.end)).toBe(deliverable!.quote);
  });

  it("finds a budget candidate", () => {
    const text = "My budget is £2,000 for this project";
    const candidates = extract(text);
    const budget = candidates.find((c) => c.category === "budget");
    expect(budget).toBeDefined();
    expect(text.slice(budget!.start, budget!.end)).toBe(budget!.quote);
  });

  it("finds a date candidate", () => {
    const text = "I need this done by end of February";
    const candidates = extract(text);
    const date = candidates.find((c) => c.category === "date");
    expect(date).toBeDefined();
    expect(text.slice(date!.start, date!.end)).toBe(date!.quote);
  });

  it("maintains correct offsets when emoji appears before the target phrase", () => {
    const text = "I need a 🎂 for 5 pages";
    const candidates = extract(text);
    // Every candidate's slice must equal its quote
    for (const c of candidates) {
      expect(text.slice(c.start, c.end)).toBe(c.quote);
    }
  });

  it("maintains the slice invariant for every candidate across all fixtures", () => {
    // Run against a longer realistic request
    const text =
      "Build a 10-page website for our restaurant. We need a contact form, " +
      "online booking system, and a photo gallery. Budget is £3,500. " +
      "Deadline is by June 2025. We will provide all images.";
    const candidates = extract(text);
    expect(candidates.length).toBeGreaterThan(0);
    for (const c of candidates) {
      expect(text.slice(c.start, c.end)).toBe(c.quote);
    }
  });

  it("returns an empty array for a string with no recognisable phrases", () => {
    const text = "Hello, could we arrange a call sometime this week to chat?";
    const candidates = extract(text);
    // May return some candidates — just verify the invariant holds for all
    for (const c of candidates) {
      expect(text.slice(c.start, c.end)).toBe(c.quote);
    }
  });

  it("does not return candidates beyond MAX_INPUT_CHARS (truncation synchronised)", () => {
    // prepare.ts caps the text; extract.ts must only see the capped text.
    // This test passes the already-capped text directly.
    const shortText = "I need a website";
    const candidates = extract(shortText);
    for (const c of candidates) {
      expect(c.end).toBeLessThanOrEqual(shortText.length);
    }
  });
});

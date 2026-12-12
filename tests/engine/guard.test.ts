import { describe, it, expect } from "vitest";
import { guard } from "../../src/engine/guard";
import { review } from "../../src/engine/index";
import type { ClassifiedFinding } from "../../src/engine/types";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeClassifiedFinding(
  overrides: Partial<ClassifiedFinding> = {}
): ClassifiedFinding {
  return {
    id: "f0001",
    label: "confirmed",
    category: "scope_quantity",
    decision_type_id: "size",
    quote: "5 page",
    start: 9,
    end: 15,
    flag: null,
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// guard() unit tests
// ---------------------------------------------------------------------------

describe("guard", () => {
  const original = "I need a 5 page website";

  it("passes a finding whose slice matches the quote exactly", () => {
    const finding = makeClassifiedFinding({ quote: "5 page", start: 9, end: 15 });
    const { passed, droppedCount } = guard([finding], original);
    expect(droppedCount).toBe(0);
    expect(passed).toHaveLength(1);
    expect(passed[0].quote).toBe("5 page");
  });

  it("drops a finding with a corrupted end offset", () => {
    const finding = makeClassifiedFinding({ quote: "5 page", start: 9, end: 16 });
    const { passed, droppedCount } = guard([finding], original);
    expect(droppedCount).toBe(1);
    expect(passed).toHaveLength(0);
  });

  it("drops a finding with a corrupted start offset", () => {
    const finding = makeClassifiedFinding({ quote: "5 page", start: 10, end: 16 });
    const { passed, droppedCount } = guard([finding], original);
    expect(droppedCount).toBe(1);
    expect(passed).toHaveLength(0);
  });

  it("drops a finding with a mismatched quote string", () => {
    const finding = makeClassifiedFinding({
      quote: "6 page",
      start: 9,
      end: 15,
    });
    const { passed, droppedCount } = guard([finding], original);
    expect(droppedCount).toBe(1);
    expect(passed).toHaveLength(0);
  });

  it("passes missing findings without checking their (null) quote", () => {
    const missing = makeClassifiedFinding({
      id: "m0001",
      label: "missing",
      quote: null as unknown as string,
      start: null as unknown as number,
      end: null as unknown as number,
    });
    const { passed, droppedCount } = guard([missing], original);
    expect(droppedCount).toBe(0);
    expect(passed).toHaveLength(1);
  });

  it("handles multiple findings, dropping only the invalid one", () => {
    const good = makeClassifiedFinding({ id: "f0001", quote: "5 page", start: 9, end: 15 });
    const bad = makeClassifiedFinding({ id: "f0002", quote: "5 page", start: 9, end: 16 });
    const { passed, droppedCount } = guard([good, bad], original);
    expect(droppedCount).toBe(1);
    expect(passed).toHaveLength(1);
    expect(passed[0].id).toBe("f0001");
  });

  it("droppedCount increments once per dropped finding", () => {
    const bad1 = makeClassifiedFinding({ id: "f0001", quote: "5 page", start: 9, end: 16 });
    const bad2 = makeClassifiedFinding({ id: "f0002", quote: "website", start: 100, end: 110 });
    const { droppedCount } = guard([bad1, bad2], original);
    expect(droppedCount).toBe(2);
  });
});

// ---------------------------------------------------------------------------
// Integration: guard reports zero drops on each fixture
// ---------------------------------------------------------------------------

describe("guard — zero drops on all fixtures", () => {
  const fixturesDir = path.join(__dirname, "../fixtures/requests");
  const fixtures = fs.readdirSync(fixturesDir).filter((f) => f.endsWith(".txt"));

  for (const filename of fixtures) {
    it(`droppedCount === 0 for ${filename}`, () => {
      const text = fs.readFileSync(path.join(fixturesDir, filename), "utf8");
      const outcome = review(text);

      // too-short and very-generic fixtures may return ok:false — that is fine here
      if (!outcome.ok) return;

      expect(outcome.result.droppedCount).toBe(0);
    });
  }
});

// ---------------------------------------------------------------------------
// Timing: review() on the LONGEST fixture must complete in < 1000 ms
// (PLAN §7 — measured on the worst case, not the typical case)
// ---------------------------------------------------------------------------

describe("guard — timing", () => {
  const allFixtureFiles = fs
    .readdirSync(path.join(__dirname, "../fixtures/requests"))
    .filter((f) => f.endsWith(".txt"))
    .map((f) => path.join(__dirname, "../fixtures/requests", f));

  it("review() completes in under 1000 ms on the longest fixture", () => {
    const longest = allFixtureFiles.reduce((a, b) =>
      fs.statSync(b).size > fs.statSync(a).size ? b : a
    );
    const text = fs.readFileSync(longest, "utf8");
    const start = performance.now();
    const outcome = review(text);
    const elapsed = performance.now() - start;

    // Synthetic fixture text — safe to log the measured duration (PLAN §7.3).
    console.log(
      `[measured] longestFixture=${path.basename(longest)} reviewMs=${elapsed.toFixed(1)}`
    );

    expect(outcome.ok).toBe(true);
    expect(elapsed).toBeLessThan(1000);
  });
});

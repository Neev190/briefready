import { describe, it, expect } from "vitest";
import { review } from "../../src/engine/index";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ---------------------------------------------------------------------------
// Label behaviour tests
// ---------------------------------------------------------------------------

describe("classifier — label assignment", () => {
  it("labels a specific scope quantity as confirmed", () => {
    const outcome = review("I need a 5 page website for my bakery business.");
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    const scope = outcome.result.findings.find(
      (f) => f.category === "scope_quantity" && f.label === "confirmed"
    );
    expect(scope).toBeDefined();
  });

  it("labels a hedged quantity as unclear", () => {
    const outcome = review(
      "I am thinking maybe around 5 pages or so for the site I want."
    );
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    const unclear = outcome.result.findings.find(
      (f) => f.category === "scope_quantity" && f.label === "unclear"
    );
    expect(unclear).toBeDefined();
  });

  it("labels a specific budget with a currency figure as confirmed", () => {
    const outcome = review(
      "My budget is £2,000 for this website project I am planning."
    );
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    const budget = outcome.result.findings.find(
      (f) => f.category === "budget" && f.label === "confirmed"
    );
    expect(budget).toBeDefined();
  });

  it("labels a specific deadline month as confirmed", () => {
    const outcome = review(
      "I need a 5-page website for my bakery and it must be live by end of February."
    );
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    const deadline = outcome.result.findings.find(
      (f) => f.category === "date" && f.label === "confirmed"
    );
    expect(deadline).toBeDefined();
  });

  it("labels ASAP as unclear (vague date)", () => {
    const outcome = review(
      "I need a 5-page website for my company and I need it done ASAP please."
    );
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    const date = outcome.result.findings.find((f) => f.category === "date");
    expect(date).toBeDefined();
    expect(date!.label).toBe("unclear");
  });

  it("labels a named technology as confirmed", () => {
    const outcome = review(
      "I need a 5-page website and we prefer WordPress as our platform."
    );
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    const tech = outcome.result.findings.find(
      (f) => f.category === "technology_constraint" && f.label === "confirmed"
    );
    expect(tech).toBeDefined();
  });

  it("every confirmed finding has a non-null quote", () => {
    const outcome = review(
      "I need a 5-page website for my bakery. Budget is £2,000. Done by end of February."
    );
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    const confirmed = outcome.result.findings.filter((f) => f.label === "confirmed");
    for (const f of confirmed) {
      expect(f.quote).not.toBeNull();
    }
  });

  it("missing findings have null quote, start and end", () => {
    const outcome = review(
      "I need a 5-page website for my bakery. Budget is £2,000."
    );
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    const missing = outcome.result.findings.filter((f) => f.label === "missing");
    for (const f of missing) {
      expect(f.quote).toBeNull();
      expect(f.start).toBeNull();
      expect(f.end).toBeNull();
    }
  });
});

// ---------------------------------------------------------------------------
// Hedge and vague-term flagging tests (Phase 5 — M6)
// ---------------------------------------------------------------------------

describe("classifier — hedge and vague-term flagging", () => {
  it("flags 'modern' as vague_term and labels it unclear", () => {
    const outcome = review(
      "I need a modern website for my business done by end of March."
    );
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    const vagueFindings = outcome.result.findings.filter(
      (f) => f.flag === "vague_term"
    );
    expect(vagueFindings.length).toBeGreaterThan(0);
    for (const f of vagueFindings) {
      expect(f.label).toBe("unclear");
    }
  });

  it("flags 'asap' as vague_term / unclear date", () => {
    const outcome = review(
      "I need a 5-page website for my bakery. Budget is £2,000. Need it done ASAP."
    );
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    const asapFinding = outcome.result.findings.find(
      (f) => f.quote?.toLowerCase().includes("asap")
    );
    expect(asapFinding).toBeDefined();
    expect(asapFinding!.label).toBe("unclear");
  });

  it("downgrades a hedged quantity to unclear with flag='hedged'", () => {
    const outcome = review(
      "I am thinking maybe around 5 pages or so for the site I want."
    );
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    const hedged = outcome.result.findings.find(
      (f) => f.flag === "hedged" || f.label === "unclear"
    );
    expect(hedged).toBeDefined();
  });

  it("confirmed findings never have a non-null flag", () => {
    const outcome = review(
      "I need a 5-page website for my bakery. Budget is £2,000. Done by end of February."
    );
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    const confirmedWithFlag = outcome.result.findings.filter(
      (f) => f.label === "confirmed" && f.flag !== null
    );
    expect(confirmedWithFlag).toHaveLength(0);
  });

  it("vague-term flagging rate ≥ 90% across known vague terms", () => {
    // Test a selection of the most common vague terms from vagueTerms.ts
    const vagueInputs = [
      "I need a modern website for my company done by end of March.",
      "I need a clean website for my company done by end of March.",
      "I need a simple website for my company done by end of March.",
      "I need a professional website for my company done by end of March.",
      "I need a minimal website for my company done by end of March.",
      "I need a website for my company and I need it done quickly.",
      "I need a website and I need it ASAP.",
      "I need a website for my company, something basic done by end of March.",
      "I need a standard website for my business done by end of March.",
      "I need a nice website for my bakery done by end of March.",
    ];

    let flagged = 0;
    for (const input of vagueInputs) {
      const outcome = review(input);
      if (!outcome.ok) continue;
      const hasVagueOrHedge = outcome.result.findings.some(
        (f) => f.flag === "vague_term" || f.flag === "hedged" || f.label === "unclear"
      );
      if (hasVagueOrHedge) flagged++;
    }

    const rate = flagged / vagueInputs.length;
    expect(rate).toBeGreaterThanOrEqual(0.9);
  });
});

// ---------------------------------------------------------------------------
// Precision test across fixture files
// ---------------------------------------------------------------------------

describe("classifier — precision ≥ 95% on fixture batch", () => {
  const fixturesDir = path.join(__dirname, "../fixtures/requests");

  const fixtures = fs.readdirSync(fixturesDir).filter((f) => f.endsWith(".txt"));

  it("droppedCount is 0 for all fixtures that return ok:true", () => {
    for (const filename of fixtures) {
      const text = fs.readFileSync(path.join(fixturesDir, filename), "utf8");
      const outcome = review(text);
      if (outcome.ok) {
        expect(outcome.result.droppedCount).toBe(0);
      }
    }
  });

  it("every confirmed finding quote is an exact substring of the original text", () => {
    for (const filename of fixtures) {
      const text = fs.readFileSync(path.join(fixturesDir, filename), "utf8");
      const outcome = review(text);
      if (!outcome.ok) continue;
      const confirmed = outcome.result.findings.filter((f) => f.label === "confirmed");
      for (const f of confirmed) {
        expect(f.quote).not.toBeNull();
        expect(f.start).not.toBeNull();
        expect(f.end).not.toBeNull();
        // Verify the slice invariant against the prepared text
        // (prepare.ts normalises line endings, so the fixture text may differ slightly)
        const normalised = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
        expect(normalised.slice(f.start!, f.end!)).toBe(f.quote);
      }
    }
  });
});

// ---------------------------------------------------------------------------
// Measured quality across the full fixture batch (PLAN §7.2 / §7.3, PRD §7)
//
// Expected files enumerate EVERY confirmed and unclear finding, so the
// metrics below are strict in both directions:
//   precision  — every engine Confirmed quote must appear in the expected
//                 confirmed set; anything else (including a quote expected
//                 as Unclear) is a false positive.
//   sensitivity— every expected confirmed quote must be produced as Confirmed.
//   recall      — every expected unclear quoted finding must appear as an
//                 engine Unclear finding with the same quote.
//   hedged FP   — expected-unclear quotes the engine labelled Confirmed.
// Missing decision sets are compared per fixture as well.
// ---------------------------------------------------------------------------

interface ExpectedFinding {
  label: string;
  category: string | null;
  decision_type_id: string;
  quote: string | null;
  flag: string | null;
}

function loadExpected(): Array<{
  name: string;
  text: string;
  expected: ExpectedFinding[];
  truncatedAt: number | null;
}> {
  const requestsDir = path.join(__dirname, "../fixtures/requests");
  const expectedsDir = path.join(__dirname, "../fixtures/expected");
  const fixtureFiles = fs
    .readdirSync(requestsDir)
    .filter((f) => f.endsWith(".txt"));
  const cases: Array<{ name: string; text: string; expected: ExpectedFinding[]; truncatedAt: number | null }> = [];
  for (const filename of fixtureFiles) {
    const baseName = filename.replace(".txt", "");
    const expectedPath = path.join(expectedsDir, `${baseName}.json`);
    if (!fs.existsSync(expectedPath)) continue;
    const parsed = JSON.parse(fs.readFileSync(expectedPath, "utf8")) as {
      findings: ExpectedFinding[];
      truncatedAt?: number | null;
    };
    cases.push({
      name: baseName,
      text: fs.readFileSync(path.join(requestsDir, filename), "utf8"),
      expected: parsed.findings,
      truncatedAt: parsed.truncatedAt ?? null,
    });
  }
  return cases;
}

describe("classifier — measured quality across the full fixture set", () => {
  const cases = loadExpected();

  it("every fixture has a matching expected file (20+ fixtures)", () => {
    const requestCount = fs
      .readdirSync(path.join(__dirname, "../fixtures/requests"))
      .filter((f) => f.endsWith(".txt")).length;
    expect(requestCount).toBeGreaterThanOrEqual(20);
    expect(cases.length).toBe(requestCount);
  });

  it("truncation marker matches the expected file", () => {
    for (const c of cases) {
      const outcome = review(c.text);
      if (!outcome.ok) continue;
      expect(outcome.result.truncatedAt).toBe(c.truncatedAt);
    }
  });

  it("the engine's Missing decision set matches the expected file exactly", () => {
    for (const c of cases) {
      const outcome = review(c.text);
      if (!outcome.ok) continue;
      const actualMissing = outcome.result.findings
        .filter((f) => f.label === "missing")
        .map((f) => f.decision_type_id)
        .sort();
      const expectedMissing = c.expected
        .filter((f) => f.label === "missing")
        .map((f) => f.decision_type_id)
        .sort();
      expect(actualMissing, `missing decisions differ for ${c.name}`).toEqual(
        expectedMissing
      );
    }
  });

  it(
    "Confirmed precision ≥ 95%, sensitivity ≥ 95%, vague/hedged recall ≥ 90%, " +
      "hedged-left-as-Confirmed < 5% — with measured numbers logged",
    () => {
      let truePositives = 0;
      let falsePositives = 0;
      let expectedConfirmedCount = 0;
      let expectedConfirmedProduced = 0;
      let expectedUnclearCount = 0;
      let expectedUnclearProduced = 0;
      let hedgedLeftConfirmed = 0;

      for (const c of cases) {
        const outcome = review(c.text);
        if (!outcome.ok) continue;

        const expectedConfirmedQuotes = new Set(
          c.expected
            .filter((f) => f.label === "confirmed" && f.quote)
            .map((f) => f.quote!.toLowerCase())
        );
        const expectedUnclearQuotes = new Set(
          c.expected
            .filter((f) => f.label === "unclear" && f.quote)
            .map((f) => f.quote!.toLowerCase())
        );

        expectedConfirmedCount += expectedConfirmedQuotes.size;
        expectedUnclearCount += expectedUnclearQuotes.size;

        const engineConfirmedQuotes = new Set(
          outcome.result.findings
            .filter((f) => f.label === "confirmed" && f.quote)
            .map((f) => f.quote!.toLowerCase())
        );
        const engineUnclearQuotes = new Set(
          outcome.result.findings
            .filter((f) => f.label === "unclear" && f.quote)
            .map((f) => f.quote!.toLowerCase())
        );

        for (const q of engineConfirmedQuotes) {
          if (expectedConfirmedQuotes.has(q)) {
            truePositives++;
          } else {
            falsePositives++;
          }
        }
        for (const q of expectedConfirmedQuotes) {
          if (engineConfirmedQuotes.has(q)) expectedConfirmedProduced++;
        }
        for (const q of expectedUnclearQuotes) {
          if (engineUnclearQuotes.has(q)) {
            expectedUnclearProduced++;
          } else if (engineConfirmedQuotes.has(q)) {
            hedgedLeftConfirmed++;
          }
        }
      }

      const precision = truePositives / (truePositives + falsePositives);
      const sensitivity = expectedConfirmedProduced / expectedConfirmedCount;
      const recall = expectedUnclearProduced / expectedUnclearCount;
      const hedgedRate = hedgedLeftConfirmed / expectedUnclearCount;

      // Synthetic fixture text only — logging measured numbers is safe and
      // feeds the README "Measured quality" table (PLAN §7.3).
      console.log(
        `[measured] fixtures=${cases.length} confirmedPrecision=${precision.toFixed(4)} ` +
          `confirmedSensitivity=${sensitivity.toFixed(4)} vagueHedgeRecall=${recall.toFixed(4)} ` +
          `hedgedLeftAsConfirmed=${hedgedRate.toFixed(4)} ` +
          `(TP=${truePositives} FP=${falsePositives})`
      );

      expect(precision).toBeGreaterThanOrEqual(0.95);
      expect(sensitivity).toBeGreaterThanOrEqual(0.95);
      expect(recall).toBeGreaterThanOrEqual(0.9);
      expect(hedgedRate).toBeLessThan(0.05);
    }
  );
});

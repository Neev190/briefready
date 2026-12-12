// tests/smoke.test.ts
// Minimal smoke test — confirms Vitest is wired correctly (PLAN.md task 1.3).
import { describe, it, expect } from "vitest";

describe("smoke", () => {
  it("1 + 1 equals 2", () => {
    expect(1 + 1).toBe(2);
  });
});

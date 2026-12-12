// tests/config.test.ts
// Verifies config.ts exports the correct defaults (PLAN.md task 1.7).
import { describe, it, expect } from "vitest";
import { MAX_INPUT_CHARS, MIN_INPUT_CHARS, APP_VERSION } from "../src/config";

describe("config", () => {
  it("MAX_INPUT_CHARS defaults to 8000", () => {
    expect(MAX_INPUT_CHARS).toBe(8000);
  });

  it("MIN_INPUT_CHARS defaults to 20", () => {
    expect(MIN_INPUT_CHARS).toBe(20);
  });

  it("APP_VERSION defaults to dev", () => {
    expect(APP_VERSION).toBe("dev");
  });
});

import { describe, it, expect } from "vitest";
import { prepare } from "../../src/engine/prepare";
import { MAX_INPUT_CHARS } from "../../src/config";

describe("prepare", () => {
  it("returns null truncatedAt when text fits within MAX_INPUT_CHARS", () => {
    const result = prepare("hello world");
    expect(result.truncatedAt).toBeNull();
    expect(result.text).toBe("hello world");
  });

  it("caps text to MAX_INPUT_CHARS and sets truncatedAt", () => {
    const long = "a".repeat(MAX_INPUT_CHARS + 1000);
    const result = prepare(long);
    expect(result.text.length).toBe(MAX_INPUT_CHARS);
    expect(result.truncatedAt).toBe(MAX_INPUT_CHARS);
  });

  it("sets truncatedAt = MAX_INPUT_CHARS exactly when text is longer", () => {
    const result = prepare("a".repeat(9000));
    expect(result.truncatedAt).toBe(MAX_INPUT_CHARS);
  });

  it("does not truncate text of exactly MAX_INPUT_CHARS", () => {
    const exact = "b".repeat(MAX_INPUT_CHARS);
    const result = prepare(exact);
    expect(result.truncatedAt).toBeNull();
    expect(result.text.length).toBe(MAX_INPUT_CHARS);
  });

  it("normalises Windows CRLF to LF", () => {
    const result = prepare("line1\r\nline2");
    expect(result.text).toBe("line1\nline2");
  });

  it("normalises old Mac CR to LF", () => {
    const result = prepare("line1\rline2");
    expect(result.text).toBe("line1\nline2");
  });

  it("handles empty string without throwing", () => {
    const result = prepare("");
    expect(result.text).toBe("");
    expect(result.truncatedAt).toBeNull();
  });
});

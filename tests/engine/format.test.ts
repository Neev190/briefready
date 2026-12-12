import { describe, it, expect } from "vitest";
import { formatBrief, formatChecklist, formatQuestions } from "../../src/engine/format";
import type { BriefField, ChecklistItem, Question } from "../../src/engine/types";

// ---------------------------------------------------------------------------
// Test fixtures
// ---------------------------------------------------------------------------

const BRIEF_FIELDS: BriefField[] = [
  { decision_type_id: "deliverable", label: "Deliverable", value: "5-page website", source_finding_id: "f0001" },
  { decision_type_id: "size", label: "Size / pages / screens", value: "5-page", source_finding_id: "f0002" },
  { decision_type_id: "features", label: "Features", value: null, source_finding_id: null },
  { decision_type_id: "deadline", label: "Deadline", value: "by end of February", source_finding_id: "f0003" },
  { decision_type_id: "budget", label: "Budget", value: null, source_finding_id: null },
  { decision_type_id: "content_owner", label: "Content owner", value: null, source_finding_id: null },
  { decision_type_id: "design_direction", label: "Design direction", value: null, source_finding_id: null },
  { decision_type_id: "technology", label: "Technology", value: "WordPress", source_finding_id: "f0004" },
  { decision_type_id: "hosting", label: "Hosting", value: null, source_finding_id: null },
  { decision_type_id: "revisions", label: "Revisions", value: null, source_finding_id: null },
  { decision_type_id: "definition_of_done", label: "Definition of done", value: null, source_finding_id: null },
];

const CHECKLIST_ITEMS: ChecklistItem[] = [
  { id: "c0001", item_text: "5-page website", status: "confirmed", is_done: false, source_finding_id: "f0001" },
  { id: "c0002", item_text: "contact form", status: "confirmed", is_done: true, source_finding_id: "f0002" },
  { id: "c0003", item_text: "Features — to be confirmed", status: "to_be_confirmed", is_done: false, source_finding_id: null },
];

const QUESTIONS: Question[] = [
  { id: "q0001", decision_type_id: "budget", question_text: "What is your budget?", priority: "ask_first", is_selected: true, source_finding_id: "m0001" },
  { id: "q0002", decision_type_id: "content_owner", question_text: "Who provides content?", priority: "ask_next", is_selected: true, source_finding_id: "m0002" },
  { id: "q0003", decision_type_id: "hosting", question_text: "Do you have hosting?", priority: "can_wait", is_selected: false, source_finding_id: "m0003" },
];

// ---------------------------------------------------------------------------
// formatBrief
// ---------------------------------------------------------------------------

describe("formatBrief", () => {
  it("contains a header line", () => {
    const text = formatBrief(BRIEF_FIELDS);
    expect(text).toContain("PROJECT BRIEF");
  });

  it("includes each decision label", () => {
    const text = formatBrief(BRIEF_FIELDS);
    expect(text).toContain("Deliverable:");
    expect(text).toContain("Budget:");
    expect(text).toContain("Technology:");
  });

  it("shows confirmed values", () => {
    const text = formatBrief(BRIEF_FIELDS);
    expect(text).toContain("5-page website");
    expect(text).toContain("WordPress");
    expect(text).toContain("by end of February");
  });

  it("shows 'To be confirmed' for null values", () => {
    const text = formatBrief(BRIEF_FIELDS);
    expect(text).toContain("To be confirmed");
  });

  it("produces 11 labelled sections", () => {
    const text = formatBrief(BRIEF_FIELDS);
    // Count lines ending with ':'
    const labelLines = text.split("\n").filter((l) => l.trim().endsWith(":"));
    expect(labelLines).toHaveLength(11);
  });
});

// ---------------------------------------------------------------------------
// formatChecklist
// ---------------------------------------------------------------------------

describe("formatChecklist", () => {
  it("contains a header line", () => {
    const text = formatChecklist(CHECKLIST_ITEMS);
    expect(text).toContain("DELIVERABLES CHECKLIST");
  });

  it("marks done items with [x]", () => {
    const text = formatChecklist(CHECKLIST_ITEMS);
    expect(text).toContain("[x] contact form");
  });

  it("marks undone items with [ ]", () => {
    const text = formatChecklist(CHECKLIST_ITEMS);
    expect(text).toContain("[ ] 5-page website");
  });

  it("includes all items", () => {
    const text = formatChecklist(CHECKLIST_ITEMS);
    expect(text).toContain("5-page website");
    expect(text).toContain("contact form");
    expect(text).toContain("Features — to be confirmed");
  });
});

// ---------------------------------------------------------------------------
// formatQuestions
// ---------------------------------------------------------------------------

describe("formatQuestions", () => {
  it("includes the greeting at the start when provided", () => {
    const text = formatQuestions(QUESTIONS, "Hi Sarah,");
    expect(text.startsWith("Hi Sarah,")).toBe(true);
  });

  it("omits greeting section when greetingText is empty", () => {
    const text = formatQuestions(QUESTIONS, "");
    expect(text.startsWith("1.")).toBe(true);
  });

  it("numbers selected questions from 1", () => {
    const text = formatQuestions(QUESTIONS, "");
    expect(text).toMatch(/^1\./m);
  });

  it("only includes is_selected questions", () => {
    const text = formatQuestions(QUESTIONS, "");
    // q0003 is not selected
    expect(text).not.toContain("Do you have hosting?");
    // q0001 and q0002 are selected
    expect(text).toContain("What is your budget?");
    expect(text).toContain("Who provides content?");
  });

  it("produces exactly N lines for N selected questions", () => {
    const text = formatQuestions(QUESTIONS, "");
    const numbered = text.split("\n").filter((l) => /^\d+\./.test(l));
    const selectedCount = QUESTIONS.filter((q) => q.is_selected).length;
    expect(numbered).toHaveLength(selectedCount);
  });

  it("shows (No questions selected.) when all deselected", () => {
    const none = QUESTIONS.map((q) => ({ ...q, is_selected: false }));
    const text = formatQuestions(none, "");
    expect(text).toContain("No questions selected");
  });
});

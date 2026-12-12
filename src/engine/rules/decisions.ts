/**
 * decisions.ts — the standard decision list.
 *
 * Every project needs an answer to each of these eleven questions before work begins.
 * When a client request does not address a decision, missing.ts creates a Missing finding
 * and questions.ts generates a client question for it.
 *
 * The priority field drives the question order in QuestionsTab (ask_first → ask_next → can_wait).
 * The whyItMatters text is shown in the Missing decisions table (M7, MissingTable.tsx).
 */

import type { DecisionTypeId, QuestionPriority } from "../types";

export interface DecisionType {
  id: DecisionTypeId;
  label: string;              // human-readable name for the brief field and UI
  whyItMatters: string;       // shown in MissingTable; explains what goes wrong if not settled
  defaultPriority: QuestionPriority;
}

// ---------------------------------------------------------------------------
// The eleven standard decision types
// ---------------------------------------------------------------------------

// Core deliverable and scope decisions — highest priority
export const DECISIONS: readonly DecisionType[] = [
  {
    id: "deliverable",
    label: "Deliverable",
    whyItMatters: "Without knowing what is being built, every other estimate is a guess.",
    defaultPriority: "ask_first",
  },
  {
    id: "size",
    label: "Size / pages / screens",
    whyItMatters:
      "The number of pages or screens is the single biggest driver of time and cost.",
    defaultPriority: "ask_first",
  },
  {
    id: "features",
    label: "Features",
    whyItMatters:
      "Undefined features lead to scope creep. Knowing them up front caps the work.",
    defaultPriority: "ask_first",
  },
  // Timeline and money decisions — still high priority
  {
    id: "deadline",
    label: "Deadline",
    whyItMatters:
      "A missing deadline means 'as soon as possible', which may not be realistic.",
    defaultPriority: "ask_first",
  },
  {
    id: "budget",
    label: "Budget",
    whyItMatters:
      "Without a budget, you cannot tell the client whether their request is feasible.",
    defaultPriority: "ask_next",
  },
  // Responsibility and content decisions
  {
    id: "content_owner",
    label: "Content owner",
    whyItMatters:
      "If the client does not supply content, someone has to write or source it — that is extra cost.",
    defaultPriority: "ask_next",
  },
  {
    id: "design_direction",
    label: "Design direction",
    whyItMatters:
      "No reference means multiple revision rounds. A reference image or brand guide shortens this.",
    defaultPriority: "ask_next",
  },
  // Technical and operational decisions — lower urgency
  {
    id: "technology",
    label: "Technology",
    whyItMatters:
      "Platform or CMS constraints may rule out certain approaches or add migration cost.",
    defaultPriority: "can_wait",
  },
  {
    id: "hosting",
    label: "Hosting",
    whyItMatters:
      "Hosting is often overlooked and becomes a blocker at launch if it was not settled early.",
    defaultPriority: "can_wait",
  },
  {
    id: "revisions",
    label: "Revisions",
    whyItMatters:
      "Without a revision limit in the brief, revision rounds are open-ended.",
    defaultPriority: "can_wait",
  },
  {
    id: "definition_of_done",
    label: "Definition of done",
    whyItMatters:
      "Without a clear done state, sign-off is subjective and disputes are hard to resolve.",
    defaultPriority: "can_wait",
  },
] as const;

/** Map from DecisionTypeId to DecisionType for O(1) lookup. */
export const DECISIONS_BY_ID: Readonly<Record<DecisionTypeId, DecisionType>> =
  Object.fromEntries(DECISIONS.map((d) => [d.id, d])) as Record<
    DecisionTypeId,
    DecisionType
  >;

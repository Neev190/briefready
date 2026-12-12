/**
 * questionBank.ts — question wording and priority per decision type.
 *
 * Each entry provides the question text to ask the client when that
 * decision is Unclear or Missing.
 *
 * Priority mirrors decisions.ts defaultPriority so the question order
 * matches the brief section order.
 */

import type { DecisionTypeId, QuestionPriority } from "../types";

export interface QuestionTemplate {
  decision_type_id: DecisionTypeId;
  question_text: string;
  priority: QuestionPriority;
}

// ask_first — these gaps block quoting or scoping entirely
export const QUESTION_BANK: readonly QuestionTemplate[] = [
  {
    decision_type_id: "deliverable",
    question_text: "What exactly are you looking to have built or designed?",
    priority: "ask_first",
  },
  {
    decision_type_id: "size",
    question_text:
      "How many pages, screens or sections should the finished product have?",
    priority: "ask_first",
  },
  {
    decision_type_id: "features",
    question_text:
      "Which specific features do you need — for example, a contact form, booking system, online payments, or user accounts?",
    priority: "ask_first",
  },
  {
    decision_type_id: "deadline",
    question_text:
      "When do you need this completed or live? Is there a hard deadline or a preferred target date?",
    priority: "ask_first",
  },
  // ask_next — important but do not block an initial scope estimate
  {
    decision_type_id: "budget",
    question_text: "What is your approximate budget for this project?",
    priority: "ask_next",
  },
  {
    decision_type_id: "content_owner",
    question_text:
      "Who will provide the content — text, images, logo and other assets? Will you supply these, or should we include content creation in the scope?",
    priority: "ask_next",
  },
  {
    decision_type_id: "design_direction",
    question_text:
      "Do you have a brand style guide, existing logo, or examples of designs you like? What look and feel are you aiming for?",
    priority: "ask_next",
  },
  // can_wait — clarify before sign-off, not necessarily in the first message
  {
    decision_type_id: "technology",
    question_text:
      "Are there any technology or platform requirements — for example, WordPress, Shopify, or a specific framework?",
    priority: "can_wait",
  },
  {
    decision_type_id: "hosting",
    question_text:
      "Do you already have hosting and a domain, or should we include that in the project?",
    priority: "can_wait",
  },
  {
    decision_type_id: "revisions",
    question_text:
      "How many rounds of revisions are you expecting to be included in the project?",
    priority: "can_wait",
  },
  {
    decision_type_id: "definition_of_done",
    question_text:
      "What does 'done' look like for this project — is it launched and live, handed over to you, or something else?",
    priority: "can_wait",
  },
] as const;

/** Map from DecisionTypeId to QuestionTemplate for O(1) lookup. */
export const QUESTION_BANK_BY_ID: Readonly<
  Record<DecisionTypeId, QuestionTemplate>
> = Object.fromEntries(
  QUESTION_BANK.map((q) => [q.decision_type_id, q])
) as Record<DecisionTypeId, QuestionTemplate>;

/**
 * state/types.ts — AppState shape and the full Action union.
 * See ARCHITECTURE.md §5.1 and §5.2.
 */

import type {
  ReviewResult,
  BriefField,
  ChecklistItem,
  Question,
} from "../engine/types";

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

export interface AppState {
  screen: "home" | "review";
  input: string;
  inputError: null | "empty" | "tooShort";
  /** Engine run status. */
  status: "idle" | "loading" | "ready" | "error";
  /** Immutable engine output. User edits go to draft, never here. */
  result: ReviewResult | null;
  /** User-editable copies derived from result. */
  draft: {
    briefFields: BriefField[];
    checklist: ChecklistItem[];
    questions: Question[];
    greetingText: string;
  } | null;
  hasEdits: boolean;
  selectedFindingId: string | null;
  activeTab: "findings" | "brief" | "checklist" | "questions";
  theme: "system" | "light" | "dark";
  dismissedFirstNotice: boolean;
  openModal: null | "privacy" | "replaceEdits" | "copyFallback";
  copyFallbackText: string;
}

export const INITIAL_STATE: AppState = {
  screen: "home",
  input: "",
  inputError: null,
  status: "idle",
  result: null,
  draft: null,
  hasEdits: false,
  selectedFindingId: null,
  activeTab: "findings",
  theme: "system",
  dismissedFirstNotice: false,
  openModal: null,
  copyFallbackText: "",
};

// ---------------------------------------------------------------------------
// Actions — 24 from ARCHITECTURE.md §5.2
// ---------------------------------------------------------------------------

export type Action =
  | { type: "SET_INPUT"; payload: string }
  | { type: "INPUT_ERROR"; payload: "empty" | "tooShort" }
  | { type: "LOAD_EXAMPLE"; payload: string }
  | { type: "REVIEW_START" }
  | { type: "REVIEW_SUCCESS"; payload: ReviewResult }
  | { type: "REVIEW_FAILURE"; payload: string }
  | { type: "NEW_REQUEST" }
  | { type: "SELECT_FINDING"; payload: string }
  | { type: "CLEAR_SELECTION" }
  | { type: "SET_TAB"; payload: AppState["activeTab"] }
  | { type: "EDIT_BRIEF_FIELD"; payload: { decision_type_id: string; value: string } }
  | { type: "TOGGLE_CHECKLIST_ITEM"; payload: string }
  | { type: "EDIT_CHECKLIST_ITEM"; payload: { id: string; item_text: string } }
  | { type: "ADD_CHECKLIST_ITEM"; payload: string }
  | { type: "REMOVE_CHECKLIST_ITEM"; payload: string }
  | { type: "UNDO_REMOVE_CHECKLIST_ITEM"; payload: ChecklistItem }
  | { type: "TOGGLE_QUESTION"; payload: string }
  | { type: "EDIT_QUESTION"; payload: { id: string; question_text: string } }
  | { type: "REMOVE_QUESTION"; payload: string }
  | { type: "EDIT_GREETING"; payload: string }
  | { type: "SET_THEME"; payload: AppState["theme"] }
  | { type: "DISMISS_FIRST_NOTICE" }
  | { type: "OPEN_MODAL"; payload: NonNullable<AppState["openModal"]>; text?: string }
  | { type: "CLOSE_MODAL" };

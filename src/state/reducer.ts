/**
 * state/reducer.ts — all state transitions in one place.
 * Pure function: (state, action) → state. No side effects.
 */

import type { AppState, Action } from "./types";
import { INITIAL_STATE } from "./types";
import { makeCounter } from "../utils/ids";

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    // -----------------------------------------------------------------------
    // Input
    // -----------------------------------------------------------------------
    case "SET_INPUT":
      return { ...state, input: action.payload, inputError: null };

    case "INPUT_ERROR":
      return { ...state, inputError: action.payload };

    case "LOAD_EXAMPLE":
      return { ...state, input: action.payload, inputError: null };

    // -----------------------------------------------------------------------
    // Review lifecycle
    // -----------------------------------------------------------------------
    case "REVIEW_START":
      return {
        ...state,
        screen: "review",
        status: "loading",
        result: null,
        draft: null,
        hasEdits: false,
        selectedFindingId: null,
        activeTab: "findings",
        openModal: null,
      };

    case "REVIEW_SUCCESS": {
      const result = action.payload;
      // Build draft as a deep copy of the engine output so user edits
      // never mutate the immutable result.
      const nextId = makeCounter("ci");
      return {
        ...state,
        status: "ready",
        result,
        draft: {
          briefFields: result.briefFields.map((f) => ({ ...f })),
          checklist: result.checklist.map((item) => ({
            ...item,
            id: nextId(),
          })),
          questions: result.questions.map((q) => ({ ...q })),
          greetingText: "",
        },
        hasEdits: false,
      };
    }

    case "REVIEW_FAILURE":
      return { ...state, status: "error" };

    case "NEW_REQUEST":
      return {
        ...INITIAL_STATE,
        theme: state.theme,
        dismissedFirstNotice: state.dismissedFirstNotice,
      };

    // -----------------------------------------------------------------------
    // Selection
    // -----------------------------------------------------------------------
    case "SELECT_FINDING":
      return { ...state, selectedFindingId: action.payload };

    case "CLEAR_SELECTION":
      return { ...state, selectedFindingId: null };

    // -----------------------------------------------------------------------
    // Tabs
    // -----------------------------------------------------------------------
    case "SET_TAB":
      return { ...state, activeTab: action.payload };

    // -----------------------------------------------------------------------
    // Brief field edits
    // -----------------------------------------------------------------------
    case "EDIT_BRIEF_FIELD": {
      if (!state.draft) return state;
      return {
        ...state,
        hasEdits: true,
        draft: {
          ...state.draft,
          briefFields: state.draft.briefFields.map((f) =>
            f.decision_type_id === action.payload.decision_type_id
              ? { ...f, value: action.payload.value }
              : f
          ),
        },
      };
    }

    // -----------------------------------------------------------------------
    // Checklist edits
    // -----------------------------------------------------------------------
    case "TOGGLE_CHECKLIST_ITEM": {
      if (!state.draft) return state;
      return {
        ...state,
        hasEdits: true,
        draft: {
          ...state.draft,
          checklist: state.draft.checklist.map((item) =>
            item.id === action.payload
              ? { ...item, is_done: !item.is_done }
              : item
          ),
        },
      };
    }

    case "EDIT_CHECKLIST_ITEM": {
      if (!state.draft) return state;
      return {
        ...state,
        hasEdits: true,
        draft: {
          ...state.draft,
          checklist: state.draft.checklist.map((item) =>
            item.id === action.payload.id
              ? { ...item, item_text: action.payload.item_text }
              : item
          ),
        },
      };
    }

    case "ADD_CHECKLIST_ITEM": {
      if (!state.draft) return state;
      const newId = `ci-${Date.now()}`;
      return {
        ...state,
        hasEdits: true,
        draft: {
          ...state.draft,
          checklist: [
            ...state.draft.checklist,
            {
              id: newId,
              item_text: action.payload,
              status: "confirmed" as const,
              is_done: false,
              source_finding_id: null,
            },
          ],
        },
      };
    }

    case "REMOVE_CHECKLIST_ITEM": {
      if (!state.draft) return state;
      return {
        ...state,
        hasEdits: true,
        draft: {
          ...state.draft,
          checklist: state.draft.checklist.filter(
            (item) => item.id !== action.payload
          ),
        },
      };
    }

    case "UNDO_REMOVE_CHECKLIST_ITEM": {
      if (!state.draft) return state;
      return {
        ...state,
        draft: {
          ...state.draft,
          checklist: [...state.draft.checklist, action.payload],
        },
      };
    }

    // -----------------------------------------------------------------------
    // Question edits
    // -----------------------------------------------------------------------
    case "TOGGLE_QUESTION": {
      if (!state.draft) return state;
      return {
        ...state,
        hasEdits: true,
        draft: {
          ...state.draft,
          questions: state.draft.questions.map((q) =>
            q.id === action.payload
              ? { ...q, is_selected: !q.is_selected }
              : q
          ),
        },
      };
    }

    case "EDIT_QUESTION": {
      if (!state.draft) return state;
      return {
        ...state,
        hasEdits: true,
        draft: {
          ...state.draft,
          questions: state.draft.questions.map((q) =>
            q.id === action.payload.id
              ? { ...q, question_text: action.payload.question_text }
              : q
          ),
        },
      };
    }

    case "REMOVE_QUESTION": {
      if (!state.draft) return state;
      return {
        ...state,
        hasEdits: true,
        draft: {
          ...state.draft,
          questions: state.draft.questions.filter(
            (q) => q.id !== action.payload
          ),
        },
      };
    }

    case "EDIT_GREETING": {
      if (!state.draft) return state;
      return {
        ...state,
        hasEdits: true,
        draft: { ...state.draft, greetingText: action.payload },
      };
    }

    // -----------------------------------------------------------------------
    // Theme, notices, modals
    // -----------------------------------------------------------------------
    case "SET_THEME":
      return { ...state, theme: action.payload };

    case "DISMISS_FIRST_NOTICE":
      return { ...state, dismissedFirstNotice: true };

    case "OPEN_MODAL":
      return {
        ...state,
        openModal: action.payload,
        copyFallbackText: action.type === "OPEN_MODAL" && action.text
          ? action.text
          : state.copyFallbackText,
      };

    case "CLOSE_MODAL":
      return { ...state, openModal: null };

    default:
      return state;
  }
}

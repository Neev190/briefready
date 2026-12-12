/**
 * useSelection.ts — wires SELECT_FINDING / CLEAR_SELECTION to keyboard and click.
 * The Escape key clears selection from anywhere on the review screen.
 */

import { useEffect } from "react";
import { useAppDispatch } from "../../state/AppContext";

export function useSelection() {
  const dispatch = useAppDispatch();

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        dispatch({ type: "CLEAR_SELECTION" });
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dispatch]);

  function select(id: string) {
    dispatch({ type: "SELECT_FINDING", payload: id });
  }

  function clear() {
    dispatch({ type: "CLEAR_SELECTION" });
  }

  return { select, clear };
}

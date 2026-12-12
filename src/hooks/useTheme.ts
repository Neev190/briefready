/**
 * useTheme.ts — reads system preference and applies an optional session override.
 * Nothing is persisted. The toggle only lasts for the current session.
 */

import { useEffect } from "react";
import { useAppState, useAppDispatch } from "../state/AppContext";

export function useTheme() {
  const { theme } = useAppState();
  const dispatch = useAppDispatch();

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "light") {
      root.setAttribute("data-theme", "light");
    } else if (theme === "dark") {
      root.setAttribute("data-theme", "dark");
    } else {
      // system — remove the attribute, let the CSS media query decide
      root.removeAttribute("data-theme");
    }
  }, [theme]);

  function setTheme(next: "system" | "light" | "dark") {
    dispatch({ type: "SET_THEME", payload: next });
  }

  // Resolve the effective theme for icon display (moon/sun)
  const prefersDark =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;

  const effective: "light" | "dark" =
    theme === "system" ? (prefersDark ? "dark" : "light") : theme;

  return { theme, effective, setTheme };
}

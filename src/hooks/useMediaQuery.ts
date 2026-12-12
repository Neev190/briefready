/**
 * useMediaQuery.ts — subscribe to a CSS media query and re-render on change.
 * Breakpoint tokens are from DESIGN.md §4.4.
 *
 * Usage:
 *   const isMobile = useMediaQuery("(max-width: 639px)");
 *   const isDesktop = useMediaQuery(`(min-width: ${BREAKPOINTS.lg})`);
 */

import { useState, useEffect } from "react";

/** DESIGN.md §4.4 breakpoints */
export const BREAKPOINTS = {
  xs: "360px",
  sm: "640px",
  md: "768px",
  lg: "1024px",
  xl: "1280px",
} as const;

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia(query).matches;
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mql = window.matchMedia(query);
    setMatches(mql.matches);

    function handler(e: MediaQueryListEvent) {
      setMatches(e.matches);
    }

    // addEventlistener is preferred; fallback for older Safari
    if (mql.addEventListener) {
      mql.addEventListener("change", handler);
      return () => mql.removeEventListener("change", handler);
    } else {
      /* eslint-disable @typescript-eslint/no-explicit-any */
      (mql as any).addListener(handler);
      return () => (mql as any).removeListener(handler);
      /* eslint-enable @typescript-eslint/no-explicit-any */
    }
  }, [query]);

  return matches;
}

/**
 * useLiveAnnounce.ts — polite aria-live announcements for screen readers.
 * Uses a single off-screen live region mounted once at the app root.
 * Polite (default): waits for the user to finish before reading.
 * Assertive: interrupts immediately (use only for errors).
 *
 * Usage:
 *   const announce = useLiveAnnounce();
 *   announce("Review complete — 3 confirmed, 2 unclear, 1 missing");
 *   announce("Error: could not complete analysis", "assertive");
 */

import { useCallback } from "react";

type Politeness = "polite" | "assertive";

/** Region ids — mounted in src/main.tsx via initLiveRegions() */
const REGION_ID: Record<Politeness, string> = {
  polite: "live-region-polite",
  assertive: "live-region-assertive",
};

/**
 * Call once at app startup (in main.tsx or App.tsx) to inject the live
 * regions into the DOM.  Calling it more than once is safe — it checks
 * for an existing element first.
 */
export function initLiveRegions(): void {
  (["polite", "assertive"] as Politeness[]).forEach((politeness) => {
    const id = REGION_ID[politeness];
    if (!document.getElementById(id)) {
      const el = document.createElement("div");
      el.id = id;
      el.setAttribute("role", politeness === "assertive" ? "alert" : "status");
      el.setAttribute("aria-live", politeness);
      el.setAttribute("aria-atomic", "true");
      // Visually hidden — copied from global.css .sr-only
      Object.assign(el.style, {
        position: "absolute",
        width: "1px",
        height: "1px",
        padding: "0",
        margin: "-1px",
        overflow: "hidden",
        clip: "rect(0,0,0,0)",
        whiteSpace: "nowrap",
        borderWidth: "0",
      });
      document.body.appendChild(el);
    }
  });
}

/**
 * Returns an `announce(message, politeness?)` function.
 * Clears the region first so identical consecutive messages still fire.
 */
export function useLiveAnnounce() {
  return useCallback(
    (message: string, politeness: Politeness = "polite") => {
      const el = document.getElementById(REGION_ID[politeness]);
      if (!el) return;
      // Clear first (forces re-read even when the message is the same)
      el.textContent = "";
      // Set in the next task so the DOM mutation is observed
      setTimeout(() => {
        el.textContent = message;
      }, 50);
    },
    []
  );
}

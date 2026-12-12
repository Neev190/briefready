/**
 * useFocusOnMount.ts — moves focus to the referenced element on mount.
 * Used to move keyboard focus to the new h1 when the screen changes.
 */

import { useEffect, useRef } from "react";

export function useFocusOnMount<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    // Small delay lets React finish painting before focusing.
    const id = setTimeout(() => {
      ref.current?.focus();
    }, 50);
    return () => clearTimeout(id);
  }, []);
  return ref;
}

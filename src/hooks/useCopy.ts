/**
 * useCopy.ts — clipboard write with 2s "Copied" feedback and fallback modal.
 * On clipboard failure, dispatches OPEN_MODAL with the text so the user
 * can manually copy from the fallback textarea.
 */

import { useState, useCallback } from "react";
import { useAppDispatch } from "../state/AppContext";
import { useLiveAnnounce } from "./useLiveAnnounce";
import { useToast } from "../components/Toast";

export interface UseCopyResult {
  copied: boolean;
  copy: (text: string) => Promise<void>;
}

export function useCopy(): UseCopyResult {
  const [copied, setCopied] = useState(false);
  const dispatch = useAppDispatch();
  const announce = useLiveAnnounce();
  const toast = useToast();

  const copy = useCallback(
    async (text: string) => {
      try {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        announce("Copied to clipboard.");
        toast.show("Copied to clipboard.", "success");
        setTimeout(() => setCopied(false), 2000);
      } catch {
        // Clipboard API unavailable — persistent error toast plus fallback
        // modal with selectable text (never fail silently).
        toast.show("Copy was blocked by the browser.", "error");
        dispatch({ type: "OPEN_MODAL", payload: "copyFallback", text });
      }
    },
    [dispatch, announce, toast]
  );

  return { copied, copy };
}

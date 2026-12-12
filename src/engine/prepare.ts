/**
 * prepare.ts — input normalisation.
 * Caps the input to MAX_INPUT_CHARS, records where it was cut,
 * and normalises line endings to \n.
 *
 * This is the first step in the engine pipeline. All subsequent steps
 * operate on PreparedInput.text, so offset bookkeeping starts here.
 */

import { MAX_INPUT_CHARS } from "../config";

export interface PreparedInput {
  /** The normalised, possibly truncated text that the rest of the engine will work on. */
  text: string;
  /**
   * The character index at which the original text was cut, or null if the full
   * text fit within MAX_INPUT_CHARS. The UI uses this to show a truncation notice
   * and a "Not reviewed" divider in the original panel.
   */
  truncatedAt: number | null;
}

/**
 * Normalises and caps the input text.
 *
 * @param rawText - The text exactly as the user pasted it.
 * @returns PreparedInput with normalised text and optional truncation marker.
 */
export function prepare(rawText: string): PreparedInput {
  // Normalise Windows (\r\n) and old Mac (\r) line endings to Unix (\n).
  // All offset calculations downstream assume \n as the line separator.
  const normalised = rawText.replace(/\r\n/g, "\n").replace(/\r/g, "\n");

  if (normalised.length <= MAX_INPUT_CHARS) {
    return { text: normalised, truncatedAt: null };
  }

  // Record the cut point in terms of the normalised string's character indices,
  // then slice. The UI can use truncatedAt to mark where the reviewed portion ends.
  return {
    text: normalised.slice(0, MAX_INPUT_CHARS),
    truncatedAt: MAX_INPUT_CHARS,
  };
}

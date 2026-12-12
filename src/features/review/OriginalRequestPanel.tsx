import { memo, useCallback, useState, type KeyboardEvent } from "react";
import type { Finding } from "../../engine/types";
import { useAppDispatch } from "../../state/AppContext";
import { useMediaQuery, BREAKPOINTS } from "../../hooks/useMediaQuery";
import styles from "./OriginalRequestPanel.module.css";

interface Segment {
  text: string;
  findingId: string | null;
  /** Label of the finding owning this span — drives the underline shape. */
  label: "confirmed" | "unclear" | null;
}

/**
 * Split the original text at all quoted finding offsets.
 * Returns an array of plain-text and marked segments.
 * We only mark confirmed and unclear findings (they have start/end).
 */
function buildSegments(text: string, findings: Finding[]): Segment[] {
  // Collect all quoted findings sorted by start offset.
  const quoted = findings
    .filter((f) => f.start !== null && f.end !== null && f.quote !== null)
    .sort((a, b) => a.start! - b.start!);

  if (quoted.length === 0) return [{ text, findingId: null, label: null }];

  const segments: Segment[] = [];
  let cursor = 0;

  for (const finding of quoted) {
    const start = finding.start!;
    const end = finding.end!;

    // Skip overlapping findings (keep the first one)
    if (start < cursor) continue;

    if (start > cursor) {
      segments.push({ text: text.slice(cursor, start), findingId: null, label: null });
    }
    segments.push({
      text: text.slice(start, end),
      findingId: finding.id,
      label: finding.label === "confirmed" ? "confirmed" : "unclear",
    });
    cursor = end;
  }

  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), findingId: null, label: null });
  }

  return segments;
}

interface OriginalRequestPanelProps {
  text: string;
  findings: Finding[];
  selectedFindingId: string | null;
  /** Character offset where review stopped; text after it was not analysed. */
  truncatedAt?: number | null;
}

export const OriginalRequestPanel = memo(function OriginalRequestPanel({
  text,
  findings,
  selectedFindingId,
  truncatedAt = null,
}: OriginalRequestPanelProps) {
  const dispatch = useAppDispatch();
  // Findings offsets are computed against the prepared (truncated) text, and
  // the reviewed portion is an exact prefix of the raw input, so marks can be
  // built from the prefix; everything past truncatedAt renders unmarked and
  // visually set aside behind a "Not reviewed" divider (DESIGN.md §5.5, F2.5).
  const reviewedText = truncatedAt !== null ? text.slice(0, truncatedAt) : text;
  const unreviewedText = truncatedAt !== null ? text.slice(truncatedAt) : "";
  const segments = buildSegments(reviewedText, findings);
  // On mobile (below lg), the panel is collapsible. Default: collapsed.
  const isDesktop = useMediaQuery(`(min-width: ${BREAKPOINTS.lg})`);
  const [expanded, setExpanded] = useState(false);

  const handleMarkClick = useCallback(
    (id: string) => {
      dispatch({ type: "SELECT_FINDING", payload: id });
    },
    [dispatch]
  );

  function handleMarkKey(e: KeyboardEvent<HTMLElement>, id: string) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleMarkClick(id);
    }
  }

  // On desktop, always show the full panel.
  // On mobile, show a toggle header + collapsible body.
  const showText = isDesktop || expanded;

  return (
    <div className={styles.panel}>
      <div className={styles.panelHeader}>
        <p className={styles.heading} aria-hidden="true">
          Original request
        </p>
        {/* Collapse toggle — only visible and meaningful on mobile */}
        {!isDesktop && (
          <button
            type="button"
            className={styles.toggleBtn}
            aria-expanded={expanded}
            aria-controls="original-request-text"
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? "Hide" : "Show"}
          </button>
        )}
      </div>
      {/* Text is rendered as React text nodes and <mark> elements.
          Never uses dangerouslySetInnerHTML — React escapes all text nodes. */}
      <p
        id="original-request-text"
        className={styles.text}
        hidden={!showText}
      >
        {segments.map((seg, i) => {
          if (!seg.findingId) {
            return <span key={i}>{seg.text}</span>;
          }
          const isSelected = seg.findingId === selectedFindingId;
          const markClass = isSelected
            ? styles.selected
            : seg.label === "confirmed"
              ? styles.confirmedMark
              : styles.unclearMark;
          return (
            <mark key={i} className={markClass}>
              <button
                type="button"
                className={styles.markBtn}
                aria-pressed={isSelected}
                onClick={() => handleMarkClick(seg.findingId!)}
                onKeyDown={(e) => handleMarkKey(e, seg.findingId!)}
              >
                {seg.text}
              </button>
            </mark>
          );
        })}
      </p>
      {truncatedAt !== null && (
        <div className={styles.notReviewed} role="separator" aria-label="Not reviewed">
          <span className={styles.notReviewedLabel}>Not reviewed</span>
          <p className={styles.unreviewedText}>{unreviewedText.trim()}…</p>
        </div>
      )}
    </div>
  );
});

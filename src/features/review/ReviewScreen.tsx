import { useRef, useEffect, useState } from "react";
import { useAppState, useAppDispatch } from "../../state/AppContext";
import { useSelection } from "./useSelection";
import { OriginalRequestPanel } from "./OriginalRequestPanel";
import { FindingsTab } from "./FindingsTab";
import { MissingTable } from "./MissingTable";
import { BriefTab } from "../brief/BriefTab";
import { ChecklistTab } from "../checklist/ChecklistTab";
import { QuestionsTab } from "../questions/QuestionsTab";
import { ReplaceEditsModal } from "../notices/ReplaceEditsModal";
import { FirstReviewNotice } from "../notices/FirstReviewNotice";
import { SummaryCard } from "../../components/SummaryCard";
import { Button } from "../../components/Button";
import { Notice } from "../../components/Notice";
import { Skeleton } from "../../components/Skeleton";
import { Tabs } from "../../components/Tabs";
import { Modal } from "../../components/Modal";
import { labelCounts, verifiedMessage } from "../../state/selectors";
import { useLiveAnnounce } from "../../hooks/useLiveAnnounce";
import styles from "./ReviewScreen.module.css";

const REVIEW_TABS = [
  { id: "findings", label: "Findings" },
  { id: "decisions", label: "Decisions" },
  { id: "brief", label: "Brief" },
  { id: "checklist", label: "Checklist" },
  { id: "questions", label: "Questions" },
];

type LocalTab = "findings" | "decisions" | "brief" | "checklist" | "questions";

export function ReviewScreen() {
  const state = useAppState();
  const dispatch = useAppDispatch();
  const { select } = useSelection();
  const announce = useLiveAnnounce();

  // Local tab state — this is the ground truth for which content is shown.
  // We also sync non-"decisions" tabs to the reducer so other parts of state
  // (like draft editing) know which section is active.
  const [activeTab, setActiveTab] = useState<LocalTab>("findings");

  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const id = setTimeout(() => headingRef.current?.focus(), 50);
    return () => clearTimeout(id);
  }, []);

  // Announce review results once when status becomes "ready" (6.3)
  const prevStatus = useRef(state.status);
  useEffect(() => {
    if (prevStatus.current !== "ready" && state.status === "ready" && state.result) {
      const c = state.result.findings.filter((f) => f.label === "confirmed").length;
      const u = state.result.findings.filter((f) => f.label === "unclear").length;
      const m = state.result.findings.filter((f) => f.label === "missing").length;
      announce(
        `Review complete — ${c} confirmed, ${u} unclear, ${m} missing.`
      );
    }
    prevStatus.current = state.status;
  }, [state.status, state.result, announce]);

  function handleTabChange(id: string) {
    const tab = id as LocalTab;
    setActiveTab(tab);
    // Sync to reducer for tabs it knows about
    if (tab !== "decisions") {
      dispatch({ type: "SET_TAB", payload: tab });
    }
  }

  function handleNewRequest() {
    if (state.hasEdits) {
      dispatch({ type: "OPEN_MODAL", payload: "replaceEdits" });
      return;
    }
    dispatch({ type: "NEW_REQUEST" });
  }

  // --- Loading ---
  if (state.status === "loading") {
    return (
      <section className={styles.screen}>
        <div className={styles.topBar}>
          <h1 className={styles.heading} tabIndex={-1} ref={headingRef}>
            Reviewing…
          </h1>
        </div>
        <div className={styles.panels}>
          <Skeleton height="300px" borderRadius="var(--radius-lg)" />
          <div
            className={styles.loadingPanel}
            aria-busy="true"
            aria-label="Loading results"
          >
            {[1, 2, 3].map((n) => (
              <div key={n} className={styles.skeletonRow}>
                <Skeleton height="2rem" width="6rem" borderRadius="var(--radius-full)" />
                <Skeleton height="2rem" />
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  // --- Error ---
  if (state.status === "error" || (state.status === "idle" && !state.result)) {
    return (
      <section className={styles.screen}>
        <h1 className={styles.heading} tabIndex={-1} ref={headingRef}>
          Review
        </h1>
        <Notice variant="error" alert>
          <p style={{ margin: 0 }}>Something went wrong analysing your request.</p>
        </Notice>
        <Button variant="secondary" onClick={() => dispatch({ type: "NEW_REQUEST" })}>
          Try again
        </Button>
      </section>
    );
  }

  if (!state.result) return null;

  const { findings, truncatedAt } = state.result;
  const counts = labelCounts(state);
  const verified = verifiedMessage(state);

  function renderTabContent() {
    if (!state.result) return null;
    switch (activeTab) {
      case "decisions":
        return <MissingTable findings={state.result.findings} />;
      case "brief":
        return <BriefTab />;
      case "checklist":
        return <ChecklistTab />;
      case "questions":
        return <QuestionsTab />;
      default:
        return (
          <FindingsTab
            findings={state.result.findings}
            selectedFindingId={state.selectedFindingId}
            onSelect={select}
          />
        );
    }
  }

  return (
    <section className={styles.screen} aria-labelledby="review-heading">
      <div className={styles.topBar}>
        <h1
          id="review-heading"
          className={styles.heading}
          tabIndex={-1}
          ref={headingRef}
        >
          Review results
        </h1>
        <Button variant="ghost" size="sm" onClick={handleNewRequest}>
          ← New request
        </Button>
      </div>

      {/* M13 — honesty notice, shown once per session */}
      {!state.dismissedFirstNotice && <FirstReviewNotice />}

      <SummaryCard
        confirmed={counts.confirmed}
        unclear={counts.unclear}
        missing={counts.missing}
        verifiedMessage={verified}
      />

      {truncatedAt !== null && (
        <Notice variant="warning">
          Your request was longer than 8,000 characters. Only the first 8,000
          characters were reviewed.
        </Notice>
      )}

      <div className={styles.panels}>
        <div className={styles.leftPanel}>
          <OriginalRequestPanel
            text={state.input}
            findings={findings}
            selectedFindingId={state.selectedFindingId}
            truncatedAt={truncatedAt}
          />
        </div>

        <div className={styles.rightPanel}>
          <Tabs
            tabs={REVIEW_TABS}
            activeId={activeTab}
            onChange={handleTabChange}
            aria-label="Review sections"
          >
            {renderTabContent()}
          </Tabs>
        </div>
      </div>

      {/* Re-run warning modal */}
      <ReplaceEditsModal
        open={state.openModal === "replaceEdits"}
        input={state.input}
      />

      {/* Copy fallback modal */}
      <Modal
        open={state.openModal === "copyFallback"}
        onClose={() => dispatch({ type: "CLOSE_MODAL" })}
        title="Copy manually"
      >
        <p style={{ marginTop: 0 }}>
          Clipboard access was blocked. Select all and copy the text below:
        </p>
        <textarea
          className={styles.fallbackTextarea}
          readOnly
          value={state.copyFallbackText}
          onFocus={(e) => e.target.select()}
          aria-label="Text to copy"
        />
      </Modal>
    </section>
  );
}

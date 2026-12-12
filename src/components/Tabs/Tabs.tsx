import {
  useRef,
  type ReactNode,
  type KeyboardEvent,
} from "react";
import styles from "./Tabs.module.css";

export interface TabItem {
  id: string;
  label: string;
}

export interface TabsProps {
  tabs: TabItem[];
  activeId: string;
  onChange: (id: string) => void;
  children: ReactNode;
  "aria-label"?: string;
}

/**
 * ARIA-compliant tab component.
 * - Arrow left/right moves between tabs (and wraps).
 * - Home/End jump to first/last tab.
 * - Tab moves focus into the panel; Shift+Tab moves focus back to the active tab.
 */
export function Tabs({
  tabs,
  activeId,
  onChange,
  children,
  "aria-label": ariaLabel = "Tabs",
}: TabsProps) {
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  function handleKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    const currentIndex = tabs.findIndex((t) => t.id === activeId);
    if (currentIndex === -1) return;

    if (e.key === "ArrowRight") {
      e.preventDefault();
      const next = (currentIndex + 1) % tabs.length;
      onChange(tabs[next].id);
      tabRefs.current[next]?.focus();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      const prev = (currentIndex - 1 + tabs.length) % tabs.length;
      onChange(tabs[prev].id);
      tabRefs.current[prev]?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      onChange(tabs[0].id);
      tabRefs.current[0]?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      onChange(tabs[tabs.length - 1].id);
      tabRefs.current[tabs.length - 1]?.focus();
    }
  }

  const panelId = `tabpanel-${activeId}`;

  return (
    <div>
      <div
        role="tablist"
        aria-label={ariaLabel}
        className={styles.tablist}
        tabIndex={-1}
      >
        {tabs.map((tab, i) => {
          const isSelected = tab.id === activeId;
          return (
            <button
              key={tab.id}
              id={`tab-${tab.id}`}
              role="tab"
              aria-selected={isSelected}
              aria-controls={panelId}
              tabIndex={isSelected ? 0 : -1}
              ref={(el) => { tabRefs.current[i] = el; }}
              className={styles.tab}
              onClick={() => onChange(tab.id)}
              onKeyDown={handleKeyDown}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div
        id={panelId}
        role="tabpanel"
        aria-labelledby={`tab-${activeId}`}
        className={styles.panel}
        tabIndex={0}
      >
        {children}
      </div>
    </div>
  );
}

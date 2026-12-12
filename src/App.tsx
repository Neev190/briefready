import { Component, type ReactNode, type ErrorInfo } from "react";
import { AppProvider, useAppState, useAppDispatch } from "./state/AppContext";
import { ToastProvider } from "./components/Toast";
import { PageShell } from "./layout/PageShell";
import { HomeScreen } from "./features/home/HomeScreen";
import { ReviewScreen } from "./features/review/ReviewScreen";
import { PrivacyModal } from "./features/notices/PrivacyModal";
import styles from "./App.module.css";

// ---------------------------------------------------------------------------
// Error boundary — catches any uncaught render error below this point
// ---------------------------------------------------------------------------

interface BoundaryState {
  hasError: boolean;
}

class ErrorBoundary extends Component<
  { children: ReactNode },
  BoundaryState
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Log only — no user text, no external service (ARCHITECTURE.md §6.3)
    console.error("[BriefReady] Uncaught render error:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className={styles.errorFallback} role="alert">
          <p>
            Something went wrong. Your text has not left this browser. Reload to
            start again.
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

// ---------------------------------------------------------------------------
// Inner component — reads state after context is available
// ---------------------------------------------------------------------------

function AppInner() {
  const { screen, openModal } = useAppState();
  const dispatch = useAppDispatch();
  void dispatch;
  return (
    <>
      {screen === "review" ? <ReviewScreen /> : <HomeScreen />}
      <PrivacyModal open={openModal === "privacy"} />
    </>
  );
}

// ---------------------------------------------------------------------------
// Root export
// ---------------------------------------------------------------------------

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <ToastProvider>
          <PageShell>
            <AppInner />
          </PageShell>
        </ToastProvider>
      </AppProvider>
    </ErrorBoundary>
  );
}

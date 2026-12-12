/**
 * a11y.test.tsx — axe accessibility checks on S1 (Home) and S2 (Review) in
 * both light and dark themes.  Covers PLAN §6.2.
 *
 * We test S1 (HomeScreen) and S2 (ReviewScreen / Findings tab) because those
 * are the screens a judge and a first-time user see.  The Brief, Checklist and
 * Questions tabs live inside the same ReviewScreen DOM node and are covered by
 * the tab-navigation tests in ReviewFlow.test.tsx.
 *
 * @vitest-environment jsdom
 */

import { describe, it, expect, afterEach, beforeEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import type { AxeResults } from "axe-core";
import App from "../../src/App";

/** Assert no axe violations; prints a readable summary on failure. */
function assertNoViolations(results: AxeResults) {
  const violations = results.violations;
  if (violations.length > 0) {
    const summary = violations
      .map(
        (v) =>
          `[${v.impact ?? "unknown"}] ${v.id}: ${v.description}\n  ` +
          v.nodes
            .slice(0, 2)
            .map((n) => n.html)
            .join("\n  ")
      )
      .join("\n\n");
    throw new Error(`axe found ${violations.length} violation(s):\n\n${summary}`);
  }
  expect(violations).toHaveLength(0);
}

/** Render the full app and return the container element. */
function renderApp() {
  const result = render(<App />);
  return result.container;
}

/** Navigate to the review screen by submitting a realistic request. */
async function navigateToReview(user: ReturnType<typeof userEvent.setup>) {
  const textarea = screen.getByRole("textbox", { name: /client request/i });
  await user.type(
    textarea,
    "I need a 5-page website for my bakery. Budget is £2,000. Deadline end of February. I will supply all photos and content."
  );
  await user.click(screen.getByRole("button", { name: /review request/i }));
  await screen.findByRole("heading", { name: /review results/i });
}

/** Set the data-theme attribute on the document root. */
function setTheme(theme: "light" | "dark" | null) {
  if (theme) {
    document.documentElement.setAttribute("data-theme", theme);
  } else {
    document.documentElement.removeAttribute("data-theme");
  }
}

/** Remove live region nodes injected by initLiveRegions so they don't
 *  accumulate across tests and confuse axe's duplicate-id check. */
function removeLiveRegions() {
  ["live-region-polite", "live-region-assertive"].forEach((id) => {
    document.getElementById(id)?.remove();
  });
}

describe("a11y — Home screen (S1)", () => {
  beforeEach(() => setTheme("light"));
  afterEach(() => {
    cleanup();
    removeLiveRegions();
    setTheme(null);
  });

  it("has no axe violations in light theme", async () => {
    const container = renderApp();
    const results = await axe(container);
    assertNoViolations(results);
  });

  it("has no axe violations in dark theme", async () => {
    setTheme("dark");
    const container = renderApp();
    const results = await axe(container);
    assertNoViolations(results);
  });
});

describe("a11y — Review screen (S2) — Findings tab", () => {
  beforeEach(() => setTheme("light"));
  afterEach(() => {
    cleanup();
    removeLiveRegions();
    setTheme(null);
  });

  it("has no axe violations in light theme after review", async () => {
    const user = userEvent.setup();
    const container = renderApp();
    await navigateToReview(user);
    const results = await axe(container);
    assertNoViolations(results);
  }, 30000);

  it("has no axe violations in dark theme after review", async () => {
    setTheme("dark");
    const user = userEvent.setup();
    const container = renderApp();
    await navigateToReview(user);
    const results = await axe(container);
    assertNoViolations(results);
  }, 30000);
});

describe("a11y — Review screen — Brief tab (S3)", () => {
  afterEach(() => {
    cleanup();
    removeLiveRegions();
    setTheme(null);
  });

  it("has no axe violations on the Brief tab", async () => {
    setTheme("light");
    const user = userEvent.setup();
    const container = renderApp();
    await navigateToReview(user);
    await user.click(screen.getByRole("tab", { name: /brief/i }));
    const results = await axe(container);
    assertNoViolations(results);
  }, 30000);
});

describe("a11y — Review screen — Questions tab (S5)", () => {
  afterEach(() => {
    cleanup();
    removeLiveRegions();
    setTheme(null);
  });

  it("has no axe violations on the Questions tab", async () => {
    setTheme("light");
    const user = userEvent.setup();
    const container = renderApp();
    await navigateToReview(user);
    await user.click(screen.getByRole("tab", { name: /questions/i }));
    const results = await axe(container);
    assertNoViolations(results);
  }, 30000);
});

// tests/setup.ts
// Global test setup — runs before every test file.
import "@testing-library/jest-dom";
import "vitest-axe/extend-expect";
import * as axeMatchers from "vitest-axe/matchers";
import { expect } from "vitest";

// Register axe matchers globally so a11y.test.tsx can use toHaveNoViolations
expect.extend(axeMatchers);

// jsdom does not implement window.matchMedia — provide a minimal stub.
// This is needed by useTheme.ts which calls window.matchMedia().
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string): MediaQueryList => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
});

// jsdom does not implement navigator.clipboard — provide a minimal stub.
// Individual tests can override this with vi.fn() to test specific behaviour.
Object.defineProperty(navigator, "clipboard", {
  writable: true,
  configurable: true,
  value: {
    writeText: () => Promise.resolve(),
  },
});

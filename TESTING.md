# BriefReady: TESTING.md

| | |
|---|---|
| **Product** | BriefReady |
| **Team** | Thehood (Suhrid Sinha, Abhay Singh, Tushar Sinha) |
| **Sources** | `PRD.md`, `FEATURES.md`, `API.md`, `ARCHITECTURE.md` |
| **Stack** | Vitest · React Testing Library · vitest-axe · Playwright (E2E, optional) |
| **Status** | v2.0 — covers MVP (M1–M13) and post-MVP server layer |

---

## Contents

1. [Principles](#1-principles)
2. [Testing tools](#2-testing-tools)
3. [Test layers and priorities](#3-test-layers-and-priorities)
4. [File layout](#4-file-layout)
5. [Test case tables by feature](#5-test-case-tables-by-feature)
6. [Edge cases and negative tests](#6-edge-cases-and-negative-tests)
7. [Test data and mocking strategy](#7-test-data-and-mocking-strategy)
8. [Coverage targets](#8-coverage-targets)
9. [Commands](#9-commands)
10. [Manual QA checklist](#10-manual-qa-checklist)
11. [CI integration](#11-ci-integration)

---

## 1. Principles

**Tests are specifications.** Each test file is the executable version of a FEATURES.md
acceptance criterion. Write the test immediately after — or alongside — the code it covers.

**Engine tests are pure Node.** `src/engine/` has no DOM, no React, no network. Engine tests
import the module directly and run synchronously. They are fast, deterministic, and must
never flicker.

**UI tests use jsdom.** Component and integration tests use React Testing Library. Query by
role, label, or visible text — never by CSS class name or internal state.

**Fixtures are ground truth.** `tests/fixtures/requests/*.txt` and `tests/fixtures/expected/*.json`
are hand-reviewed. When expected output changes, update the file and explain the change in
the commit message. Never auto-generate expected output from the engine.

**Test one feature at a time.** Write the tests for a feature, run them, fix failures, then
move to the next feature. Do not accumulate failing tests.

**Privacy by construction in tests.** Test inputs must never be real client text. Use the
five fixture files or write synthetic inputs. Never log test inputs to external services.

---

## 2. Testing tools

| Tool | Version | Layer | Purpose |
|---|---|---|---|
| **Vitest** | `^1.x` | All | Test runner, assertion library, coverage |
| **@testing-library/react** | `^16.x` | UI | Render components and query by accessible role |
| **@testing-library/user-event** | `^14.x` | UI | Realistic keyboard and pointer events |
| **@testing-library/jest-dom** | `^6.x` | UI | DOM matchers (`.toBeVisible()`, `.toHaveValue()`, etc.) |
| **vitest-axe** | `^0.x` | UI a11y | axe-core WCAG AA automated checks in jsdom |
| **jsdom** | `^24.x` | UI | DOM environment for Vitest |
| **Playwright** | `^1.x` | E2E | Full browser flows against the deployed URL |

**Not used (and why):**
- Jest — Vitest is configuration-compatible and faster with Vite's transform pipeline.
- Cypress — Playwright is lighter for one E2E spec; Cypress adds ~200 MB to devDependencies.
- Storybook — the team is small; isolated stories would duplicate effort the RTL tests already cover.

---

## 3. Test layers and priorities

Three layers, executed in this order. A lower layer must pass before the layer above it is
trusted.

```
Layer 3 — E2E (Playwright, optional)
  Full browser, deployed URL, Flow A and Flow B

Layer 2 — UI / integration (Vitest + RTL)
  React components wired to real state; engine called; browser APIs mocked

Layer 1 — Unit (Vitest, Node)
  Engine functions in isolation; pure inputs and outputs; no DOM
```

### Priority order within each layer

| Priority | What | Why |
|---|---|---|
| P0 — must never break | Evidence guard (`guard.ts`) | A regression here shows the user fabricated quotes |
| P0 — must never break | Input validation (engine + UI) | Empty/too-short input must never reach the engine silently |
| P1 — critical path | Classifier precision ≥ 95% | The core value of the product |
| P1 — critical path | Copy output format | Users paste this directly into emails — a formatting bug is visible |
| P2 — important | Hedge and vague-term flagging ≥ 90% | PRD §7 quality metric |
| P2 — important | Edit and re-run modal | Prevents silent data loss |
| P3 — helpful | Accessibility (axe) | WCAG AA target; important but non-blocking for first release |
| P3 — helpful | Responsive layout | Desktop-first; mobile is good-to-have |

---

## 4. File layout

```
tests/
├── setup.ts                       matchMedia stub, clipboard stub
├── smoke.test.ts                  1 + 1 = 2 (runner sanity check)
├── config.test.ts                 MAX_INPUT_CHARS, MIN_INPUT_CHARS, APP_VERSION
│
├── fixtures/
│   ├── requests/
│   │   ├── typical-website.txt    Full realistic request (5-page bakery site)
│   │   ├── budget-and-deadline.txt Budget + deadline; no deliverable
│   │   ├── heavily-hedged.txt     "maybe", "around", "ASAP", "modern"
│   │   ├── no-details.txt         Polite availability email; no project details
│   │   └── too-short.txt          16 chars — below MIN_INPUT_CHARS
│   └── expected/
│       ├── typical-website.json
│       ├── budget-and-deadline.json
│       ├── heavily-hedged.json
│       ├── no-details.json
│       └── too-short.json         { ok: false, error: "tooShort" }
│
├── engine/                        Layer 1 — pure unit tests
│   ├── prepare.test.ts            M1 input normalisation
│   ├── extract.test.ts            M3 offset accuracy, multi-byte
│   ├── classifier.test.ts         M3 label precision, M6 hedge/vague flagging
│   ├── guard.test.ts              M5 evidence guard, timing
│   ├── missing.test.ts            M7 missing decision detection
│   ├── brief.test.ts              M9 brief field values
│   ├── questions.test.ts          M11 priority order, one per topic
│   ├── checklist.test.ts          M10 confirmed/placeholder items
│   └── format.test.ts             M12 plain-text copy formatters
│
├── ui/                            Layer 2 — UI integration
│   ├── HomeScreen.test.tsx        M1 paste, validate, example, submit
│   ├── ReviewFlow.test.tsx        M2 M3 M4 M5 M7 M8 flow A
│   ├── EditAndCopy.test.tsx       M9 M10 M11 M12 flow B; re-run modal
│   └── a11y.test.tsx              M13 WCAG AA on all screens, both themes
│
└── e2e/
    └── core-flow.spec.ts          Flow A + B on live URL (Playwright, optional)
```

---

## 5. Test case tables by feature

### F1 — Paste input (M1)

| # | Scenario | Input | Expected result | Priority |
|---|---|---|---|---|
| 1.1 | Empty submit | Click Review with no text | `role="alert"` with "Please paste a client request" | P0 |
| 1.2 | Too-short submit | Type 5 chars, click Review | `role="alert"` with "too short" | P0 |
| 1.3 | MIN boundary — one below | `MIN_INPUT_CHARS - 1` chars | Error shown, stays on Home | P0 |
| 1.4 | MIN boundary — exact | `MIN_INPUT_CHARS` chars exactly | Navigates to Review screen | P1 |
| 1.5 | Valid submit | Paste 50-char request, Review | Review screen appears with `h1 "Review results"` | P1 |
| 1.6 | Error clears on type | Submit empty, then type | Alert disappears | P2 |
| 1.7 | Load example | Click "Try an example" | Textarea fills with text > MIN_INPUT_CHARS | P2 |
| 1.8 | Example does not auto-submit | Click "Try an example" | Stays on Home screen | P2 |
| 1.9 | Character counter | Type to 7999 chars | Counter shows "7,999 / 8,000" | P3 |
| 1.10 | Keyboard submit | Focus textarea, type valid text, Tab to Review, Enter | Review screen appears | P2 |

### F2 — Original request view (M2)

| # | Scenario | Input | Expected result | Priority |
|---|---|---|---|---|
| 2.1 | Text shown verbatim | Submit "I need a 5-page website" | Exact text visible in left panel | P1 |
| 2.2 | No dangerouslySetInnerHTML | Input with `<script>` tags | Rendered as plain text, not HTML | P0 |
| 2.3 | Marks on confirmed findings | Submit request with known confirmed phrase | `<mark>` wraps the phrase | P1 |
| 2.4 | No mark on missing findings | Missing decisions | No `<mark>` for missing items | P1 |
| 2.5 | Truncation divider | Input 9000 chars | "Not reviewed" notice visible | P2 |

### F3 — Classifier (M3)

| # | Scenario | Input | Expected result | Priority |
|---|---|---|---|---|
| 3.1 | Specific scope → Confirmed | "I need a 5-page website" | `scope_quantity` finding, label `confirmed` | P1 |
| 3.2 | Named feature → Confirmed | "It needs a contact form" | `feature` finding, label `confirmed` | P1 |
| 3.3 | Currency budget → Confirmed | "Budget is £2,000" | `budget` finding, label `confirmed` | P1 |
| 3.4 | Month deadline → Confirmed | "Done by end of February" | `date` finding, label `confirmed` | P1 |
| 3.5 | Named technology → Confirmed | "We prefer WordPress" | `technology_constraint` finding, label `confirmed` | P1 |
| 3.6 | Responsibility → Confirmed | "I will provide the photos" | `responsibility` finding, label `confirmed` | P1 |
| 3.7 | No details → all Missing | 30-char generic message | Zero confirmed/unclear; 11 missing findings | P1 |
| 3.8 | droppedCount is zero | All 5 fixture files | `droppedCount === 0` for each | P0 |
| 3.9 | Precision ≥ 95% | Fixture batch | TP / (TP + FP) ≥ 0.95 | P1 |
| 3.10 | Engine returns ReviewResult | Typical website input | `ok: true`, `result.findings.length > 0` | P1 |
| 3.11 | Engine never throws | Any input string | Returns `ReviewOutcome`, never throws | P0 |

### F4 — Quoted evidence (M4)

| # | Scenario | Input | Expected result | Priority |
|---|---|---|---|---|
| 4.1 | Quote block visible | Submit with confirmed finding | Quote text renders in FindingCard | P1 |
| 4.2 | Quote is exact | Submit "5-page website" | Card shows "5-page" or "5-page website" verbatim | P0 |
| 4.3 | No quote for Missing | Request with missing decisions | FindingCard for missing has no quote block | P1 |
| 4.4 | HTML chars in quote | Input with `<b>bold</b>` | Rendered as plain text `<b>bold</b>` | P0 |
| 4.5 | Long quote wraps | Quote > 80 chars | No truncation; card expands | P3 |

### F5 — Evidence guard (M5)

| # | Scenario | Input | Expected result | Priority |
|---|---|---|---|---|
| 5.1 | Correct offsets pass | Valid finding with matching slice | `droppedCount === 0`, finding in result | P0 |
| 5.2 | Wrong end offset dropped | Finding with `end + 1` | `droppedCount === 1`, finding absent | P0 |
| 5.3 | Wrong start offset dropped | Finding with `start - 1` | `droppedCount === 1` | P0 |
| 5.4 | Mismatched quote string dropped | Same offsets, wrong `quote` | `droppedCount === 1` | P0 |
| 5.5 | Missing findings skipped | Missing finding (null quote) | Passes through, `droppedCount` unchanged | P0 |
| 5.6 | Verified badge shows | All quotes valid | "All N quotes verified" badge in SummaryCard | P1 |
| 5.7 | Timing under 1 s | Longest fixture | `review()` completes in < 1000 ms | P1 |

### F6 — Vague-term and hedge flagging (M6)

| # | Scenario | Input | Expected result | Priority |
|---|---|---|---|---|
| 6.1 | "modern" → vague_term | "I need a modern website" | Finding with `flag: "vague_term"`, `label: "unclear"` | P1 |
| 6.2 | "ASAP" → vague_term | "Done ASAP" | Date finding `label: "unclear"` | P1 |
| 6.3 | "around 5 pages" → hedged | "around 5 pages or so" | `scope_quantity` finding `label: "unclear"` | P1 |
| 6.4 | Confirmed never has flag | Valid confirmed findings | All confirmed findings have `flag: null` | P0 |
| 6.5 | Flagging rate ≥ 90% | 10 inputs each with one vague term | ≥ 9/10 inputs produce a vague or hedged finding | P1 |
| 6.6 | Flag shown in UI | Submit request with "modern" | "Vague term" indicator on FindingCard | P2 |

### F7 — Missing-decision detection (M7)

| # | Scenario | Input | Expected result | Priority |
|---|---|---|---|---|
| 7.1 | Only 2 decisions covered | "Website by March" (deliverable + deadline) | 9 missing findings | P1 |
| 7.2 | Missing IDs are correct | 2-decision request | `deliverable` and `deadline` NOT in missing set | P1 |
| 7.3 | Missing have null quote | Any request | All missing findings have `quote: null`, `start: null`, `end: null` | P0 |
| 7.4 | Missing table shows all 11 | Submit any request | Decisions tab lists all 11 rows | P1 |
| 7.5 | Covered decisions show ✓ | 5-page WordPress site with deadline | `size`, `technology`, `deadline` show "Addressed" | P2 |

### F8 — Click-to-highlight (M8)

| # | Scenario | Input | Expected result | Priority |
|---|---|---|---|---|
| 8.1 | Click card → marks highlight | Click FindingCard | Corresponding `<mark>` gets selected style | P1 |
| 8.2 | Click mark → card selects | Click `<mark>` in original panel | Corresponding FindingCard gets `aria-pressed="true"` | P1 |
| 8.3 | Escape clears selection | Select finding, press Escape | Both card and mark return to unselected | P1 |
| 8.4 | Keyboard-accessible | Tab to FindingCard, Enter | Same highlight behaviour as click | P2 |

### F9 — Draft brief (M9)

| # | Scenario | Input | Expected result | Priority |
|---|---|---|---|---|
| 9.1 | 11 fields rendered | Navigate to Brief tab | Exactly 11 `BriefFieldCard` components visible | P1 |
| 9.2 | Confirmed value shown | Budget confirmed in finding | Budget field shows the quote | P1 |
| 9.3 | Unconfirmed → "To be confirmed" | No deliverable in input | Deliverable field shows "To be confirmed" | P1 |
| 9.4 | No value from unclear/missing | Unclear finding for a decision | Brief field still shows "To be confirmed" | P0 |
| 9.5 | Edit a field | Click field, type, Tab | Field updates; `hasEdits: true` | P1 |
| 9.6 | Copy brief | Click "Copy brief" | Clipboard receives text starting "PROJECT BRIEF" | P1 |

### F10 — Deliverables checklist (M10)

| # | Scenario | Input | Expected result | Priority |
|---|---|---|---|---|
| 10.1 | Confirmed items listed | "5-page website, contact form" | Checklist shows "5-page" and "contact form" items | P1 |
| 10.2 | Placeholder for unconfirmed | No deliverable confirmed | "Deliverable — to be confirmed" placeholder present | P1 |
| 10.3 | Tick an item | Click checkbox | Item shows strikethrough; `is_done: true` | P1 |
| 10.4 | Add an item | Type text, click Add | New item appears at bottom | P1 |
| 10.5 | Remove with undo | Click remove icon | Item disappears; Undo button appears for 5 s | P2 |
| 10.6 | Copy checklist | Click "Copy checklist" | Clipboard receives text with `[x]` and `[ ]` markers | P1 |

### F11 — Client questions (M11)

| # | Scenario | Input | Expected result | Priority |
|---|---|---|---|---|
| 11.1 | One per decision | Any request | `questions.length === unique(decision_type_ids).length` | P1 |
| 11.2 | Priority order | Any request | ask_first → ask_next → can_wait in rendered order | P1 |
| 11.3 | All selected by default | Navigate to Questions tab | All checkboxes checked | P1 |
| 11.4 | No question for confirmed | Budget confirmed | No budget question visible | P1 |
| 11.5 | Deselect removes from copy | Uncheck one question, copy | Deselected text absent from clipboard | P1 |
| 11.6 | Priority tiers labelled | Questions tab rendered | "Ask first", "Ask next", "Can wait" tier headings | P2 |

### F12 — Edit and copy (M12)

| # | Scenario | Input | Expected result | Priority |
|---|---|---|---|---|
| 12.1 | Edit brief field | Click field, type, blur | Field value updates in state | P1 |
| 12.2 | Edit sets hasEdits | Edit any field | `hasEdits: true` in state | P1 |
| 12.3 | Re-run with edits → modal | Edit field, click New request | `ReplaceEditsModal` appears | P1 |
| 12.4 | Keep my edits | Modal appears, click Keep | Modal closes, edits preserved | P1 |
| 12.5 | Replace and review | Modal appears, click Replace | New review runs, draft replaced | P1 |
| 12.6 | Copy brief success | Click Copy brief | Clipboard called with correct text | P1 |
| 12.7 | Copy fallback modal | Clipboard rejected | Modal opens with selectable textarea | P1 |
| 12.8 | Copy questions with greeting | Type greeting, copy | Output starts with greeting text | P2 |

### F13 — Privacy and honesty notices (M13)

| # | Scenario | Input | Expected result | Priority |
|---|---|---|---|---|
| 13.1 | Privacy pill visible | Home screen | "Text stays in your browser" pill in Navbar | P1 |
| 13.2 | Privacy modal opens | Click privacy pill | Modal with privacy explanation appears | P1 |
| 13.3 | Privacy modal closes | Escape or Close | Modal closes, focus returns to pill | P1 |
| 13.4 | First notice shown | First review result | FirstReviewNotice with "check each one" text | P1 |
| 13.5 | First notice dismissed | Click "Got it" | Notice disappears, does not reappear this session | P1 |
| 13.6 | Footer honesty note | Any screen | Footer reads "Labels are suggestions — check each one." | P2 |

---

## 6. Edge cases and negative tests

### Input edge cases (engine layer)

| Case | Input | Expected behaviour |
|---|---|---|
| Empty string | `""` | `{ ok: false, error: "empty" }` |
| Whitespace only | `"   \n\n   "` | `{ ok: false, error: "empty" }` |
| Exactly MIN_INPUT_CHARS - 1 | 19 chars | `{ ok: false, error: "tooShort" }` |
| Exactly MIN_INPUT_CHARS | 20 chars | `{ ok: true, ... }` (may have no findings) |
| MAX_INPUT_CHARS + 1 | 8001 chars | `truncatedAt === 8000`, engine runs on first 8000 |
| Emoji before target phrase | "Need a 🎂 for 5 pages" | Offsets correct; `slice(start, end) === quote` |
| Windows line endings | `"line1\r\nline2"` | Normalised to `\n` before analysis |
| Null bytes | Input containing `\x00` | Stripped by prepare.ts or treated as whitespace |
| Only vague terms | "Something modern and simple please" | No confirmed findings; vague_term findings; all 11 missing |
| All 11 decisions in one request | Comprehensive request | Zero missing findings |

### UI edge cases

| Case | Behaviour |
|---|---|
| Submit while review is loading | Review button is disabled (`aria-busy="true"`) |
| Paste HTML into textarea | Rendered as plain text; no script execution |
| Resize window while on Review screen | Two-panel layout reflows correctly at 768 px |
| Refresh page on Review screen | Returns to Home (state is in-memory only — by design) |
| Theme toggle on Review screen | All tokens update; no layout shift |

### Negative / security tests

| Case | Expected behaviour |
|---|---|
| `<script>alert(1)</script>` in input | Rendered as literal text; no alert fires |
| `javascript:` URL in input | Treated as plain text; no navigation |
| `<img src=x onerror=alert(1)>` in input | Rendered as text; no error fires |
| Clipboard write throws | Fallback modal opens with text |
| `navigator.clipboard` undefined | Same fallback modal |
| Engine throws an unexpected error | Returns `{ ok: false, error: "..." }`; UI shows error banner |

---

## 7. Test data and mocking strategy

### Fixture files (ground truth)

Twenty-one hand-reviewed `.txt` / `.json` pairs in `tests/fixtures/`. They are the reference for
precision measurement. Never auto-generate them from the engine; review engine output by hand,
fix the engine where the label is wrong, then record the reviewed result.

| File | Purpose |
|---|---|
| `typical-website.txt` | Full request; covers most categories |
| `budget-and-deadline.txt` | Budget + deadline only; tests missing detection |
| `heavily-hedged.txt` | Vague + hedged terms; tests M6 |
| `no-details.txt` | Polite email; zero project details |
| `too-short.txt` | 16 chars; validates `tooShort` error path |
| `app-react-native.txt` | Mobile app request; React Native, hedged screen count |
| `copywriting-landing-page.txt` | Copywriting deliverable; word-count size; brand guidelines |
| `logo-and-brand.txt` | Design request; concepts as size; revision rounds |
| `video-explainer.txt` | Video deliverable; "$3k" budget; hedged "if possible" scope |
| `detailed-full-request.txt` | All 11 decisions stated — zero Missing findings |
| `ecommerce-shopify.txt` | E-commerce request; hedged budget correctly Unclear |
| `hedge-heavy-everything.txt` | Every figure hedged — no Confirmed finding survives |
| `mixed-language.txt` | English + German fragment; ₹ budget confirms |
| `availability-vague-only.txt` | Availability enquiry; vague terms only |
| `conflicting-scope.txt` | One-page vs ten sections (V2-1 candidate) |
| `agency-multi-page.txt` | Very detailed; hosting/revisions/done covered |
| `portfolio-figma.txt` | Design-type request; Figma technology; brand colours |
| `blog-ghost.txt` | Blog setup; relative "within 3 weeks" deadline |
| `booking-app-indian-budget.txt` | Booking app; INR budget; stated hosting |
| `minimal-vague-only.txt` | Pure vagueness — vague-term findings only |
| `long-truncated.txt` | 8,832 chars; truncation at 8,000 with findings intact |

### Browser API mocks (in `tests/setup.ts`)

```typescript
// window.matchMedia — not implemented in jsdom
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false, media: query, onchange: null,
    addListener: () => {}, removeListener: () => {},
    addEventListener: () => {}, removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
});

// navigator.clipboard — not implemented in jsdom
Object.defineProperty(navigator, "clipboard", {
  writable: true, configurable: true,
  value: { writeText: () => Promise.resolve() },
});
```

### Clipboard spy (per-test, using vi.spyOn)

```typescript
// In tests that assert clipboard content:
const writeMock = vi.spyOn(navigator.clipboard, "writeText")
  .mockResolvedValue(undefined);
// After interaction:
expect(writeMock).toHaveBeenCalledOnce();
expect(writeMock.mock.calls[0][0]).toContain("PROJECT BRIEF");
// Always restore:
afterEach(() => vi.restoreAllMocks());

// For clipboard failure tests:
vi.spyOn(navigator.clipboard, "writeText")
  .mockRejectedValue(new Error("Not allowed"));
```

**Do not use `Object.defineProperty` to mock clipboard in individual tests** — use
`vi.spyOn`. `Object.defineProperty` can produce ordering-dependent failures across tests.

### Engine mocking in UI tests

UI tests that need a ReviewResult without running the full engine should provide a minimal
mock result directly through the AppProvider. Do not import and call `review()` in UI tests
when you are testing UI wiring, not engine logic:

```typescript
// tests/helpers/mockReviewResult.ts
import type { ReviewResult } from "../../src/engine/types";

export const MOCK_RESULT: ReviewResult = {
  findings: [
    {
      id: "f0001", label: "confirmed", category: "scope_quantity",
      decision_type_id: "size", quote: "5-page", start: 9, end: 15, flag: null,
    },
    {
      id: "m0001", label: "missing", category: null,
      decision_type_id: "deliverable", quote: null, start: null, end: null, flag: null,
    },
  ],
  briefFields: [
    { decision_type_id: "deliverable", label: "Deliverable", value: null, source_finding_id: null },
    { decision_type_id: "size", label: "Size", value: "5-page", source_finding_id: "f0001" },
  ],
  checklist: [],
  questions: [
    { id: "q0001", decision_type_id: "deliverable", question_text: "What are you building?",
      priority: "ask_first", is_selected: true, source_finding_id: "m0001" },
  ],
  droppedCount: 0,
  truncatedAt: null,
};
```

### External service mocks

For post-MVP server tests that import service-layer modules:

```typescript
// Mock the entire service module
vi.mock("../../server/services/email", () => ({
  sendMagicLink: vi.fn().mockResolvedValue(undefined),
  sendPasswordReset: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("../../server/services/ai", () => ({
  extractCandidatesWithAI: vi.fn().mockResolvedValue([]),
}));
```

### __dirname in ESM test files

Vitest runs as ESM. Use this pattern in every test file that needs `__dirname`:

```typescript
import { fileURLToPath } from "node:url";
import path from "node:path";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
```

---

## 8. Coverage targets

Coverage is **reported but not enforced as a CI gate**. Use it to find untested paths, not
as a metric to game.

| Layer | Target | Current (Phase 7) |
|---|---|---|
| `src/engine/` | ≥ 90% lines | Measured in CI |
| `src/state/` | ≥ 85% lines | Measured in CI |
| `src/features/` | ≥ 70% lines | Measured in CI |
| `src/components/` | ≥ 60% lines | Measured in CI |
| `src/hooks/` | ≥ 70% lines | Measured in CI |

**Precision targets (PRD §7):** all five are asserted in `classifier.test.ts` /
`guard.test.ts` against the full 21-fixture set, and measured numbers are printed
as `[measured]` lines for the README quality table.

| Metric | Target | Test file |
|---|---|---|
| Confirmed quote → exact match | 100% | `guard.test.ts` |
| Confirmed finding precision | ≥ 95% | `classifier.test.ts` |
| Confirmed finding sensitivity (expected Confirmed produced) | ≥ 95% | `classifier.test.ts` |
| Vague-term flagging recall | ≥ 90% | `classifier.test.ts` |
| Hedged-left-as-Confirmed rate | < 5% | `classifier.test.ts` |
| `review()` time on longest fixture | < 1 s | `guard.test.ts` timing test |

---

## 9. Commands

```bash
# Run all tests once (used by CI)
npm test

# Watch mode — reruns affected tests on file save
npm run test:watch

# Single file
npx vitest run tests/engine/guard.test.ts

# Pattern match across all files
npx vitest run --reporter=verbose classifier

# Coverage report (HTML output at coverage/index.html)
npm run test:coverage

# Lint + typecheck + test + build (full CI pipeline locally)
npm run lint && npm run typecheck && npm test && npm run build

# End-to-end (requires PLAYWRIGHT_BASE_URL and npm run dev running)
npm run test:e2e
```

---

## 10. Manual QA checklist

Run before every release. Requires a keyboard and a real browser (Chrome and Firefox).
No mouse allowed for the keyboard section.

### Flow A — keyboard only

| # | Step | Pass when |
|---|---|---|
| A1 | Open `/` in a private window | Home screen loads; focus on textarea |
| A2 | Tab through all interactive elements | Textarea → Review → Try an example, in that order; visible focus ring on each |
| A3 | Press Enter on "Try an example" | Textarea fills; no auto-submit |
| A4 | Press Tab to Review, Enter | Review screen appears |
| A5 | Press Tab through tabs | Findings → Decisions → Brief → Checklist → Questions with arrow keys |
| A6 | Press Enter on a FindingCard | Mark in original panel highlights; card shows `aria-pressed="true"` |
| A7 | Press Escape | Highlight clears |
| A8 | Tab to Brief tab, Enter | Brief tab opens |
| A9 | Tab to first editable field, Enter | Edit mode opens |
| A10 | Type, Tab to leave | Value saves; "To be confirmed" placeholder gone |
| A11 | Tab to "Copy brief", Enter | "Copied" label appears on button |
| A12 | Tab to Questions tab, Enter | Questions grouped by priority |
| A13 | Tab to first question checkbox, Space | Checkbox unchecks |
| A14 | Tab to "Copy questions", Enter | Copy fires (selected count ≥ 1) |
| A15 | Tab to Checklist tab | Checklist items visible |
| A16 | Tab to first checkbox, Space | Item ticks |
| A17 | Tab to Add input, type text, Tab to Add button, Enter | New item added |
| A18 | Tab to Remove button, Enter | Item disappears; Undo visible |

### Flow B — screen reader (NVDA + Firefox or VoiceOver + Safari)

| # | Step | Pass when |
|---|---|---|
| B1 | Submit empty form | Screen reader announces error |
| B2 | Complete a review | Screen reader announces "Review results" heading on screen change |
| B3 | Select a finding | Screen reader announces the finding quote |
| B4 | Copy brief | Screen reader announces "Copied" via live region |
| B5 | Open Privacy modal | Screen reader announces modal title; focus moves in |
| B6 | Dismiss modal | Focus returns to privacy pill |

### Visual checks (both light and dark mode)

| # | Check | Pass when |
|---|---|---|
| V1 | Confirmed badge colour | Green background (`--color-success-subtle`) |
| V2 | Unclear badge colour | Yellow/amber (`--color-warning-subtle`) |
| V3 | Missing badge colour | Red (`--color-error-subtle`) |
| V4 | "To be confirmed" placeholder | Dashed border, muted italic text |
| V5 | Dark mode tokens | Background is `--color-bg` (`#0E1218`); no raw hex visible |
| V6 | Focus ring visible | Blue outline on every focused element |
| V7 | Mobile layout (375 px) | Panels stack; all tabs reachable; no horizontal scroll |
| V8 | Print view | Not required for MVP; skip |

### Pre-release sign-off

All items must be checked before merging to `main` and deploying:

- [ ] `npm run lint && npm run typecheck && npm test && npm run build` all exit 0
- [ ] `npm test` output shows 0 failing tests
- [ ] Live URL opens in a private browser window
- [ ] Flow A end-to-end completes on the live URL without a walkthrough
- [ ] Flow B copy-to-clipboard works on the live URL
- [ ] Error boundary message does not contain user text
- [ ] Privacy modal opens and states text stays in the browser
- [ ] All three team members have commits visible on `main`

---

## 11. CI integration

The workflow in `.github/workflows/ci.yml` runs four sequential jobs:

```
lint → typecheck → test → build
```

All four must pass on every push and pull request before merging.

**Coverage artifact:** `npm run test:coverage` generates `coverage/` and uploads it as a
GitHub Actions artifact. It does not gate the build — it is for the team's visibility.

**E2E job (optional):** add a fifth job after `build` once a preview deployment URL is
available:

```yaml
e2e:
  needs: build
  runs-on: ubuntu-latest
  steps:
    - uses: actions/checkout@v4
    - uses: actions/setup-node@v4
      with: { node-version: 18 }
    - run: npm ci
    - run: npx playwright install --with-deps chromium
    - run: npm run test:e2e
      env:
        PLAYWRIGHT_BASE_URL: ${{ vars.PREVIEW_URL }}
```

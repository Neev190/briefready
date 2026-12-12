# BriefReady: ARCHITECTURE.md

| | |
|---|---|
| Product | BriefReady |
| Team | Thehood (Suhrid Sinha, Abhay Singh, Tushar Sinha) |
| Sources of truth | `PRD.md` (Draft v1, 10 Dec 2026) and `DESIGN.md` (v1.0). Feature IDs (M1 to M13, V2-x, L-x) and screen IDs (S1 to S7) refer to them. |
| Status | v1.0, for Round 2 (The Build) |
| Scope | MVP (M1 to M13). V2 and Later are noted only where the structure must leave room for them. |

> **Guiding decision.** The PRD fixes the shape of this system: a static site, a deterministic rule-based engine, all processing in the browser, nothing stored, no analytics, no server-side AI (PRD goal 6, non-goals, section 9). So BriefReady has **no backend and no database**. The sections below say so explicitly rather than invent components to fill the slots.

---

## 1. Architecture at a glance

BriefReady is a single-page app that ships as static files. The user's text is pasted into the page, a pure TypeScript "review engine" turns it into findings, and the UI renders those findings. Nothing leaves the tab.

```
 Browser tab (the whole product)
+--------------------------------------------------------------+
|  UI layer (React components, DESIGN.md tokens)               |
|     S1 Home   S2 Findings   S3 Brief   S4 Checklist   S5 Qs  |
|        |  actions                         ^ state             |
|        v                                  |                   |
|  App state (one reducer + context, in memory only)            |
|        |  review(text)                    ^ ReviewResult      |
|        v                                  |                   |
|  Review engine (pure TS, no DOM, no network)                  |
|     normalize > extract > classify > hedge/vague >            |
|     missing decisions > EVIDENCE GUARD > brief/checklist/qs   |
+--------------------------------------------------------------+
        ^ static files only (HTML, JS, CSS, WOFF2 fonts)
        |
  Static host (CDN)          <- the only server in the system
```

Three properties follow from this and are protected throughout the document:

1. **Privacy by construction.** There is no endpoint the text could be sent to.
2. **Deterministic and testable.** Same input, same output. The "100% of quotes match" metric is an automated test, not a promise.
3. **Judge-proof deployment.** A static link has no server to fail during judging.

---

## 2. Recommended tech stack

| Layer | Choice | Reason |
|---|---|---|
| Frontend framework | **React 18 + TypeScript** | The most popular, best-documented UI stack; types keep the engine's data model honest across three contributors. |
| Build tool | **Vite** | Zero-config, fast, outputs plain static files that any host serves. |
| Styling | **Plain CSS with CSS Modules**, using the custom properties from DESIGN.md section 4.8 | DESIGN.md is already written as CSS variables; no styling library is needed and nothing can drift from the tokens. |
| Icons | **lucide-react** | Mandated by DESIGN.md 4.7; bundled, so no CDN. |
| Fonts | **@fontsource packages** (Inter, Source Serif 4, JetBrains Mono) | Self-hosted WOFF2 from npm, only the weights DESIGN.md 3.2 lists, no third-party requests. |
| State management | **React `useReducer` + Context** (no library) | The state is small and single-session; a state library would be extra weight for no gain. |
| Review engine | **Hand-written TypeScript modules + JSON-like rule tables** | The PRD chooses a deterministic engine; plain functions are the easiest thing to test and explain to judges. |
| Backend | **None** | The PRD requires a static site with browser-only processing. |
| Database | **None** | The PRD forbids server-side storage; session state lives in memory and is lost on refresh by design. |
| Third-party services | **None at runtime** | No analytics, no CDN fonts, no AI API. Keeps the privacy promise literally true. |
| Hosting | **Vercel or Netlify static hosting** (GitHub Pages as fallback) | Free, deploys from GitHub on every push, gives a stable HTTPS link; the choice and owner are PRD open question 6. |
| Unit and integration tests | **Vitest** | Same config as Vite; runs the engine fixtures and the evidence-guard test on every push. |
| Component tests | **React Testing Library** | Tests the keyboard and click-to-highlight behaviour the way a user does. |
| Accessibility checks | **axe-core (via `vitest-axe`) and Lighthouse** | Matches DESIGN.md 7.6; catches contrast and label regressions early. |
| End-to-end test (optional, one spec) | **Playwright** | One happy-path test of Flow A and Flow B on the deployed link; skip if time runs short. |
| Lint and format | **ESLint + Prettier** | The standard pair; see section 7. |
| CI | **GitHub Actions** (lint, typecheck, test, build) | Free, and gives the visible per-member commit history the event asks for. |

Disclosure list for the event rules: React, Vite, TypeScript, Lucide, Fontsource (Inter, Source Serif 4, JetBrains Mono), Vitest, Testing Library, axe-core, Playwright, ESLint, Prettier, GitHub Actions, the chosen host, and any AI tool used while building.

### What is deliberately not used

| Not used | Why |
|---|---|
| Next.js or any SSR framework | Needs a server runtime or adds complexity; the product has one page and no data fetching. |
| Redux, Zustand, MobX | State is one session object; a reducer is enough. |
| Tailwind or a component library | DESIGN.md forbids tokens that are not defined in it; plain CSS keeps that rule enforceable. |
| React Router | There are two views (Home, Review) and no deep links to preserve, since nothing is stored. See 5.1. |
| localStorage, IndexedDB, cookies | The PRD says nothing is stored. (V2-5 local history would be the first feature to add this, behind a delete button.) |
| A Web Worker | The PRD target is under 1 second for typical text; the synchronous engine meets it. See section 9 for when to add one. |
| Any LLM or API call | A non-goal for the MVP. Reserved as L-1, see section 10. |

---

## 3. Folder and file structure

```
briefready/
├── ARCHITECTURE.md              this file
├── DESIGN.md                    UI source of truth
├── PRD.md                       product source of truth
├── README.md                    run, test, deploy; tool and AI disclosure
├── package.json
├── tsconfig.json
├── vite.config.ts
├── vitest.config.ts
├── eslint.config.js
├── .prettierrc
├── .env.example                 documented build-time variables (section 8)
├── .gitignore
├── index.html                   lang="en", viewport (zoom allowed), root div
├── .github/
│   └── workflows/
│       └── ci.yml               lint, typecheck, test, build
├── public/
│   └── favicon.svg
├── src/
│   ├── main.tsx                 mounts <App />, imports global CSS and fonts
│   ├── App.tsx                  provider + screen switch (Home or Review)
│   ├── config.ts                MAX_INPUT_CHARS, MIN_INPUT_CHARS, thresholds (one place)
│   │
│   ├── engine/                  PURE TypeScript. No React, no DOM, no network.
│   │   ├── index.ts             review(text): ReviewResult  (the only public entry)
│   │   ├── types.ts             Finding, Span, Label, ReviewResult, BriefField, etc.
│   │   ├── prepare.ts           length cap, cut-off detection, offset bookkeeping
│   │   ├── extract.ts           finds candidate phrases per category (rule matching)
│   │   ├── classify.ts          assigns Confirmed / Unclear / Missing to candidates
│   │   ├── hedges.ts            hedge and negation detection; downgrades Confirmed
│   │   ├── missing.ts           standard decisions check (M7); creates Missing findings
│   │   ├── guard.ts             EVIDENCE GUARD: exact-match check, drops failures (M5)
│   │   ├── brief.ts             builds brief fields from Confirmed findings only (M9)
│   │   ├── checklist.ts         builds checklist items (M10)
│   │   ├── questions.ts         builds prioritised questions, one per topic (M11)
│   │   ├── format.ts            plain-text formatters for copy (brief, checklist, questions)
│   │   └── rules/               DATA, not logic. Easy to grow from the test set.
│   │       ├── decisions.ts     the standard decision list and their "why it matters" text
│   │       ├── patterns.ts      deliverables, features, quantities, dates, budget, tech, exclusions
│   │       ├── vagueTerms.ts    "modern", "simple", "ASAP", "quickly", ...
│   │       ├── hedgeWords.ts    "maybe", "about", "something like", ...
│   │       └── questionBank.ts  question wording and priority per decision
│   │
│   ├── state/
│   │   ├── types.ts             AppState, Action
│   │   ├── reducer.ts           all state transitions in one place
│   │   ├── AppContext.tsx       provider and hooks (useAppState, useAppDispatch)
│   │   └── selectors.ts         derived values (counts, open checklist items, selected questions)
│   │
│   ├── components/              reusable pieces, each with its own .module.css
│   │   ├── Button/
│   │   ├── TextArea/            request textarea + counter (5.2)
│   │   ├── EditableField/       inline-editable text, "To be confirmed" style
│   │   ├── Checkbox/
│   │   ├── Badge/               Confirmed, Unclear, Missing, Verified, priority, count
│   │   ├── Card/                base card and variants
│   │   ├── FindingCard/
│   │   ├── SummaryCard/
│   │   ├── BriefFieldCard/
│   │   ├── QuestionCard/
│   │   ├── Notice/              info, warning, error, success banners
│   │   ├── Tabs/                tablist with keyboard support
│   │   ├── Table/               Missing decisions table, reflows below 640px
│   │   ├── Toast/               toast region and hook
│   │   ├── Modal/               dialog, alertdialog, bottom-sheet on mobile
│   │   ├── Spinner/ Skeleton/ EmptyState/
│   │   └── Icon.tsx             typed wrapper over lucide-react with size and aria rules
│   │
│   ├── features/                one folder per screen area
│   │   ├── home/                S1
│   │   │   ├── HomeScreen.tsx
│   │   │   └── exampleRequests.ts
│   │   ├── review/              S2 shell
│   │   │   ├── ReviewScreen.tsx
│   │   │   ├── OriginalRequestPanel.tsx    text with <mark> highlights (5.5)
│   │   │   ├── useSelection.ts             finding <-> phrase selection, Escape to clear
│   │   │   ├── FindingsTab.tsx
│   │   │   └── MissingTable.tsx
│   │   ├── brief/               S3  BriefTab.tsx
│   │   ├── checklist/           S4  ChecklistTab.tsx
│   │   ├── questions/           S5  QuestionsTab.tsx, CopyBar.tsx
│   │   └── notices/             S7  PrivacyModal.tsx, ReplaceEditsModal.tsx, FirstReviewNotice.tsx
│   │
│   ├── layout/
│   │   ├── Navbar.tsx           wordmark, privacy pill, theme toggle
│   │   ├── Footer.tsx           honesty note
│   │   ├── SkipLink.tsx
│   │   └── PageShell.tsx        landmarks (header, main, footer), max width, padding
│   │
│   ├── hooks/
│   │   ├── useCopy.ts           clipboard write, "Copied" for 2s, toast, fallback modal
│   │   ├── useTheme.ts          system preference + session toggle, nothing stored
│   │   ├── useMediaQuery.ts     breakpoints from DESIGN.md 4.4
│   │   ├── useFocusOnMount.ts   moves focus to the new h1 (7.2)
│   │   └── useLiveAnnounce.ts   polite live region messages
│   │
│   ├── styles/
│   │   ├── tokens.css           DESIGN.md 4.8, copied verbatim (light, dark, data-theme)
│   │   ├── fonts.css            @fontsource imports, only the listed weights
│   │   ├── global.css           reset, body, focus ring, link style, scroll-padding-top: 72px
│   │   └── reducedMotion.css    prefers-reduced-motion overrides
│   │
│   └── utils/
│       ├── escape.ts            never needed for React text nodes; used by plain-text builders
│       ├── ids.ts               stable id generator for findings, questions, checklist rows
│       └── text.ts              small string helpers
│
└── tests/
    ├── fixtures/
    │   ├── requests/            20+ varied requests as .txt files
    │   └── expected/            expected labels per request (hand-written, reviewed)
    ├── engine/
    │   ├── guard.test.ts        every quote of every fixture is an exact substring
    │   ├── classifier.test.ts   precision of Confirmed, hedge downgrades, vague flags
    │   ├── missing.test.ts
    │   ├── brief.test.ts        brief contains only Confirmed values
    │   ├── questions.test.ts    one per topic, priority order
    │   └── format.test.ts       copy output exactly as specified
    ├── ui/
    │   ├── HomeScreen.test.tsx          empty and too-short errors, example loader
    │   ├── ReviewFlow.test.tsx          review, select, highlight, reverse select, Escape
    │   ├── EditAndCopy.test.tsx         edit, copy, re-run modal
    │   └── a11y.test.tsx                axe on S1 to S5 in both themes
    └── e2e/
        └── core-flow.spec.ts    optional Playwright run against the deployed link
```

Structure rules:

- `engine/` never imports from `components/`, `features/`, `state/` or `hooks/`. This keeps it testable alone and reusable by a future Web Worker or CLI.
- `engine/rules/` holds data tables so that growing coverage from the test set means editing a list, not logic.
- A component imports only from `components/`, `hooks/`, `utils/`, `state/` and `engine/types.ts`. A feature may import from all of those.
- One `config.ts` owns the numeric limits so "8,000" lives in exactly one place (DESIGN.md 5.2 asks for this).

---

## 4. Data flow

### 4.1 Systems involved

| System | Role | Involved? |
|---|---|---|
| Frontend (browser) | UI, state, and the review engine | Yes, everything happens here |
| Backend | none | No |
| Database | none | No |
| Third-party services at runtime | none | No |
| Static host / CDN | Serves the same files to every visitor | Yes, but only at page load, and it never receives user text |
| GitHub / CI | Builds and tests code before deploy | Build time only |

The only network traffic during use is the initial download of HTML, JS, CSS and fonts. After load, the product works with the network off.

### 4.2 Flow A: paste, review, verify

```
User pastes text
   |
   v
HomeScreen  --- dispatch SET_INPUT(text) ---> reducer (state.input)
   |
User presses Review
   |
   v
validate (config.ts): empty or too short? --yes--> dispatch INPUT_ERROR, stay on S1
   |no
   v
dispatch REVIEW_START  (status: "loading", S2 shows skeletons and original text)
   |
   v
engine.review(text)   [synchronous, pure]
   1. prepare:   cut to MAX_INPUT_CHARS, remember "text was cut"
   2. extract:   rule patterns find candidate phrases with start/end offsets
   3. classify:  Confirmed or Unclear per candidate
   4. hedges:    hedge/negation/vague terms downgrade or flag
   5. missing:   standard decisions with no candidate become Missing findings
   6. GUARD:     for each Confirmed/Unclear finding, check
                 original.slice(start, end) === quote exactly;
                 failures are dropped and counted (droppedCount)
   7. derive:    brief fields, checklist items, questions from the surviving findings
   -> returns ReviewResult
   |
   v
dispatch REVIEW_SUCCESS(result)   (or REVIEW_FAILURE(error) on a thrown error)
   |
   v
ReviewScreen renders: Summary (counts + "All N quotes verified"), Findings, Missing table,
                      original text with <mark> spans; focus moves to h1; live region announces
```

### 4.3 Click-to-highlight (M8)

Selection is just one id in state, `selectedFindingId`.

```
click finding card ---> dispatch SELECT_FINDING(id) ---> state.selectedFindingId = id
click <mark> ---------> dispatch SELECT_FINDING(id)        |
Escape ---------------> dispatch CLEAR_SELECTION           v
                                   OriginalRequestPanel: marks with that id get "selected" style
                                   and scrollIntoView; FindingsTab: card gets "selected" style
                                   and scrollIntoView
```

Both directions use the same action, so there is no separate code path to keep in sync. Offsets are computed by the engine, so the panel only splits the string at known positions and renders text nodes inside `<mark>` elements. React escapes text nodes, so pasted text is never inserted as HTML.

### 4.4 Flow B: edit and copy

```
Edit brief field / checklist row / question text
   --> dispatch EDIT_BRIEF_FIELD | EDIT_CHECKLIST_ITEM | EDIT_QUESTION
   --> state.edits (marks the draft as "edited", used by the re-run warning)

Copy (brief | checklist | questions)
   --> engine/format.ts builds plain text from current state (not from the original result)
   --> navigator.clipboard.writeText(text)
        success --> button shows "Copied" 2s, Success toast, polite announcement
        failure --> Error toast + modal with the text in a read-only selectable textarea
```

### 4.5 Re-run with edits (Flow D)

```
Review pressed again
   |-- state.hasEdits ? --> open "Replace your edits?" (alertdialog)
   |        Keep my edits -> close, nothing changes
   |        Replace and review again -> dispatch REVIEW_START and run flow 4.2
   '-- no edits -> run flow 4.2 directly
```

### 4.6 What is and is not persisted

| Data | Where it lives | Lifetime |
|---|---|---|
| Pasted request, findings, brief, checklist, questions | In-memory reducer state | Until the tab is closed or refreshed |
| Theme choice | In-memory only (system `prefers-color-scheme` is the default each load) | Current session |
| First-review notice dismissed | In-memory only | Current session |
| Anything else | Nowhere | n/a |

---

## 5. State management

### 5.1 Approach

One reducer, one context, in memory. No persistence layer.

```ts
// Shape only. Implementation comes later.
type AppState = {
  screen: "home" | "review";
  input: string;
  inputError: null | "empty" | "tooShort";
  status: "idle" | "loading" | "ready" | "error";
  result: ReviewResult | null;       // immutable engine output, the original findings
  draft: {                           // user-editable copies derived from result
    briefFields: BriefField[];
    checklist: ChecklistItem[];
    questions: Question[];
  } | null;
  hasEdits: boolean;                 // drives the "Replace your edits?" modal
  selectedFindingId: string | null;
  activeTab: "findings" | "brief" | "checklist" | "questions";
  theme: "system" | "light" | "dark";
  dismissedFirstNotice: boolean;
  openModal: null | "privacy" | "replaceEdits" | "copyFallback";
};
```

Key decisions:

- **`result` is never mutated.** User edits go to `draft`. This keeps the evidence (original findings and quotes) separate from the user's editable copy, which is what makes "Replace your edits" and any V2 change history (V2-2) possible without a rewrite.
- **Screens are a state value, not routes.** There are two views, nothing is stored, and a refresh returns to Home by design. The `useFocusOnMount` hook handles the "move focus to the new `h1`" rule from DESIGN.md 7.2.
- **Derived values are selectors**, not stored: counts per label, open checklist items, selected-question count, "all quotes verified" message.
- **Toasts** have their own small context (queue of up to 3) because they are triggered from many places.
- **Local component state** is used for purely visual things (hover, a field being focused, a collapsed original panel on mobile).

### 5.2 Actions (complete MVP list)

`SET_INPUT`, `INPUT_ERROR`, `LOAD_EXAMPLE`, `REVIEW_START`, `REVIEW_SUCCESS`, `REVIEW_FAILURE`, `NEW_REQUEST`, `SELECT_FINDING`, `CLEAR_SELECTION`, `SET_TAB`, `EDIT_BRIEF_FIELD`, `TOGGLE_CHECKLIST_ITEM`, `EDIT_CHECKLIST_ITEM`, `ADD_CHECKLIST_ITEM`, `REMOVE_CHECKLIST_ITEM`, `UNDO_REMOVE_CHECKLIST_ITEM`, `TOGGLE_QUESTION`, `EDIT_QUESTION`, `REMOVE_QUESTION`, `EDIT_GREETING`, `SET_THEME`, `DISMISS_FIRST_NOTICE`, `OPEN_MODAL`, `CLOSE_MODAL`.

---

## 6. Error-handling strategy

Principle (from DESIGN.md Principle 3 and the PRD): fail safe and fail visibly. When unsure, the product asks. It never hides a problem and never shows a guess as a fact.

### 6.1 Engine-level (safe failure)

| Situation | Behaviour |
|---|---|
| A rule does not recognise a phrase | It becomes a **Missing** finding and a question. Never an invented Confirmed point. |
| A finding's quote does not exactly match the original text | The **evidence guard drops it** and increments `droppedCount`. The Summary card shows "N findings were removed because their quote could not be matched to your text." |
| Hedge or negation near a detail | The point is downgraded to Unclear (precision over recall). |
| A rule module throws | `review()` catches it, returns `{ ok: false, error }`, and the UI shows the analysis error banner. No partial result is shown. |
| Input longer than `MAX_INPUT_CHARS` | Engine reviews only the first N characters and returns `truncatedAt`. UI shows the Warning notice and the "Not reviewed" divider. |
| Nothing recognisable | Engine returns zero Confirmed items; the UI shows the "no stated details" notice and the standard questions. |

The engine returns a result object (`{ ok: true, result }` or `{ ok: false, error }`) instead of throwing across the boundary, so the UI has one place to handle failure.

### 6.2 UI-level

| Situation | Behaviour | DESIGN.md |
|---|---|---|
| Empty or too-short input | Inline field error with icon and text; stay on S1 | 5.2, S1 |
| Analysis error | Error banner in the right panel with a "Try again" button; original text unchanged | S2 |
| Clipboard fails | Error toast (does not auto-dismiss) plus a modal with selectable text | 5.7, S6 |
| Uncaught render error | A single React **error boundary** at the app root shows a plain message ("Something went wrong. Your text has not left this browser. Reload to start again.") | n/a |
| Missing font or icon file | System fallback font stack applies; layout uses fallbacks from DESIGN.md 3.1 | 3.1 |

### 6.3 Rules for developers

1. No `console.log` of user text, ever (privacy). Logging in production is off.
2. No `catch` that swallows silently. Every catch either dispatches a state change or shows a toast.
3. User-facing error text follows the voice rules in DESIGN.md 1.1: short, direct, no exclamation marks.
4. Errors are announced: `role="alert"` only for blocking errors, polite live regions otherwise (DESIGN.md 7.4).

---

## 7. Naming conventions and code style

### 7.1 Naming

| Thing | Convention | Example |
|---|---|---|
| React components and their files | `PascalCase` | `FindingCard.tsx` |
| Component folders | `PascalCase`, with `index.ts` re-export | `components/Badge/` |
| Hooks | `camelCase`, prefix `use` | `useCopy.ts` |
| Engine modules, utilities | `camelCase` files | `missing.ts`, `format.ts` |
| Functions and variables | `camelCase`, verb-first for functions | `buildBrief`, `selectedFindingId` |
| Types and interfaces | `PascalCase`, no `I` prefix | `Finding`, `ReviewResult` |
| Constants | `UPPER_SNAKE_CASE` | `MAX_INPUT_CHARS` |
| Reducer actions | `UPPER_SNAKE_CASE` strings | `SELECT_FINDING` |
| CSS Module files | same name as the component | `FindingCard.module.css` |
| CSS classes (in modules) | `camelCase` | `.quoteBlock` |
| CSS custom properties | exactly as in DESIGN.md | `--color-primary`, `--space-4` |
| Test files | `<name>.test.ts(x)` | `guard.test.ts` |
| Fixture files | `kebab-case` | `website-quick-and-modern.txt` |
| Git branches | `type/short-name` | `feat/evidence-guard` |
| Commits | Conventional Commits | `feat(engine): add evidence guard` |

Domain vocabulary is fixed by the design system and must not be renamed in code or UI: the labels are `confirmed`, `unclear` and `missing` (UI text "Confirmed", "Unclear", "Missing", "To be confirmed"); priority tiers are `askFirst`, `askNext`, `canWait`.

### 7.2 Code style

- **TypeScript strict mode** on. No `any` without a comment explaining why.
- **Prettier** defaults: 2 spaces, double quotes, semicolons, trailing commas, 100-character width.
- **ESLint** with `@typescript-eslint`, `react-hooks`, and `jsx-a11y` (it catches missing labels and keyboard handlers, which matters for DESIGN.md section 7).
- Function components only; named exports (no default exports) except `App`.
- One component per file; keep files under about 200 lines, and split when larger.
- Engine functions are **pure**: input in, output out, no module-level mutable state, no `Date`, no randomness. Ids come from content-based hashing or a counter local to one `review()` call so results are reproducible in tests.
- **No raw HEX, no raw px outside the DESIGN.md scales, no new font names** in any CSS file (DESIGN.md binding rule). A simple stylelint or grep check in CI can enforce this.
- Never use `dangerouslySetInnerHTML`. The CI lint config bans it.
- Comments explain why, not what. Every rule table in `engine/rules/` has a one-line comment per entry group saying what it catches.
- Accessibility is part of "done": every interactive component has its keyboard behaviour and focus style before it is merged.

### 7.3 Definition of done for a pull request

Lint, typecheck, tests and build pass in CI; keyboard check done for any UI change; checked in light and dark; engine changes include a fixture or test case; no new token, color or font added without updating DESIGN.md first.

---

## 8. Environment variables

The app has no server and no secrets. Only **build-time** public variables exist (Vite exposes variables prefixed `VITE_`). Everything has a safe default in `config.ts`, so the app builds with no `.env` file at all.

| Variable | Default | Purpose |
|---|---|---|
| `VITE_MAX_INPUT_CHARS` | `8000` | Input character limit (DESIGN.md 5.2; PRD open question 5). |
| `VITE_MIN_INPUT_CHARS` | `20` | Below this the "too short" error shows. |
| `VITE_APP_VERSION` | `dev` | Shown in the footer or README for judging; set from the git tag or commit by CI. |
| `VITE_BASE_PATH` | `/` | Only needed if deployed to a sub-path such as GitHub Pages (`/briefready/`). |

Rules:

- **Never** put an API key, token or secret in any `VITE_` variable: everything with that prefix ships to every visitor.
- There are intentionally **no** analytics, error-tracking or AI-provider variables. If L-1 (guarded AI) is ever built, its keys must live on a server, never in the browser bundle.
- Hosting credentials (deploy tokens) live only in the host's or GitHub's secret store, never in the repository. `.env` is git-ignored; `.env.example` is committed.

---

## 9. Scalability and performance notes

### 9.1 What "scale" means here

Because each user's work happens in their own browser and the host serves static files, **user growth costs almost nothing and adds no load to any app server**. The CDN absorbs traffic. The limits that matter are input size and engine speed, not user count.

### 9.2 Performance targets and how they are met

| Target (PRD / DESIGN.md) | Approach |
|---|---|
| Paste to full result under 1 second for a typical request | Typical input is a few hundred to a couple of thousand characters. The engine does a handful of linear passes (regex and word-list scans) over capped text, so it finishes in milliseconds. Measure with `performance.now()` in a test on the longest fixture. |
| Input up to `MAX_INPUT_CHARS` | Hard cap in `prepare.ts` bounds the worst case. Regexes are written without nested quantifiers to avoid catastrophic backtracking. |
| Fast first load | Small bundle: no UI library, no router, no state library. Fonts are WOFF2, `font-display: swap`, only the listed weights. Target: under about 200 KB of JavaScript, gzipped. |
| Smooth highlighting | The original panel renders one `<mark>` per finding span; with a capped input this is tens of nodes at most. Selection changes re-render only the panel and the cards (memoise `FindingCard`). |
| No layout shift | Skeletons keep final dimensions (DESIGN.md 5.10); fonts have fallback stacks. |
| Reduced motion | Handled in `reducedMotion.css` with durations set to zero. |

### 9.3 Reliability

- Static hosting with no backend means no server to fail during judging. Deploy early, retest in a private window (PRD risk table).
- Pin dependency versions with the lockfile; CI builds from the lockfile.
- The deployed link must work with the network blocked after load; test this once.

### 9.4 When growth would justify more architecture

| Trigger | Change | Keeps the privacy promise? |
|---|---|---|
| Typical input grows large, or engine exceeds about 100 ms | Move `engine.review` into a Web Worker (the engine is already pure and DOM-free, so this is a wrapper, not a rewrite) | Yes |
| V2-4 Export (Markdown, PDF, Word) | Add Markdown first (string building). PDF and Word via small client-side libraries, loaded lazily so the main bundle stays small | Yes |
| V2-5 Local history | Add IndexedDB behind a small `storage/` module with a visible delete-all button; off by default and disclosed in the privacy modal | Yes, on-device only |
| V2-1, V2-3 Contradiction check, project-type packs | New engine modules (`contradictions.ts`) and new files in `engine/rules/packs/`; UI reuses existing cards and notices | Yes |
| V2-2 Client-reply loop | Re-run `review` on original plus reply; compare findings by id to show a change history. Already supported by keeping `result` immutable | Yes |
| V2-6 Question ranking by impact | Add an impact weight to `questionBank.ts` | Yes |
| L-1 Guarded AI | Introduce a small server or edge function as a proxy, opt-in per request, with an explicit consent message. Model output must pass through the **same evidence guard**, so it can only ever quote the client | **No by default.** Text would leave the browser, so it needs explicit opt-in, a new privacy notice, and a PRD decision |
| L-2 to L-5 (client form, extension, languages, team workspace) | These introduce accounts or servers; treat as a new architecture phase, not an extension of this one | Needs redesign |

---

## 10. Testing and quality (how the PRD metrics are made checkable)

| PRD metric | Test |
|---|---|
| 100% of Confirmed or Unclear quotes exactly match the request | `guard.test.ts` runs the engine on every fixture and asserts each quote equals `original.slice(start, end)`. Fails the build if any do not. |
| 95% or higher of Confirmed findings are correct | `classifier.test.ts` compares engine output to `tests/fixtures/expected/` for 20+ requests and reports precision. |
| 90% or higher of listed vague terms flagged | Same test set; counts flagged versus present. |
| Under 5% of hedged statements left as Confirmed | Same test set; includes hedged cases ("about 5 pages", "maybe a logo"). |
| Under 1 second for typical input | Timing assertion on a representative fixture. |
| Brief contains no unstated assumption | `brief.test.ts` asserts every non-"To be confirmed" value traces to a Confirmed finding. |
| Keyboard and accessibility | `a11y.test.tsx` (axe) plus the manual checklist in DESIGN.md 7.6. |

Fixtures should be varied (websites, apps, design, copywriting; very short, very detailed, hedged, negated, non-English fragments) and written by all three team members, which also supports the event's contribution requirement.

---

## 11. Suggested build order (follows the PRD cut line)

1. Project scaffold, tokens, fonts, CI, deploy a blank page to the host (retest the link in a private window).
2. `engine` types, `prepare`, `guard`, and a first rule set. Core of M3, M4, M5 first, with tests.
3. S1 Home plus S2 Findings with the original panel and highlights (M1, M2, M8).
4. `missing`, `brief`, `questions`, `format` and their tabs (M7, M9, M11, M12). Copy works end to end.
5. Checklist (M10), vague and hedge refinements (M6), edge-case states (Flow D).
6. Notices and modals (M13), then accessibility pass in light and dark.
7. Expand fixtures and rules from test results; record measured numbers for the judges.

If time runs short, cut in the PRD order: M13 polish, example loader details, then M8 reverse selection. Never cut M3, M4, M5, M9, M11 or M12.

---

## 12. Decisions that need team confirmation

1. **Hosting platform and owner** (PRD open question 6): recommended Vercel or Netlify, with GitHub Pages as fallback. Decide who owns the account and deploy.
2. **Screen switching without a router.** If the team wants shareable deep links to the Review screen, note that this is impossible by design (nothing is stored); the router is not needed.
3. **Playwright E2E spec** is optional; keep it only if time allows after the Vitest suites.
4. **Engine in the main thread for MVP**, with a Web Worker as a later change if timing demands it.
5. **Build-time variables** (section 8) are limited to limits and base path; confirm the limit of 8,000 matches the DESIGN.md decision.

---

## 13. Change log

| Version | Date | Change |
|---|---|---|
| 1.0 | 10 Dec 2026 | Initial architecture for Round 2 (M1 to M13, with V2 and Later compatibility notes) |

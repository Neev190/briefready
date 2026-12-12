# BriefReady

**Paste a vague client request. Get an editable brief that separates what was confirmed from what is unclear or missing, plus the questions to send the client.**

---

## Screenshots

> _Screenshots will be added once the UI is built._

| Home — paste input | Review — findings + original | Brief + Questions |
|---|---|---|
| `docs/screenshots/home.png` | `docs/screenshots/review.png` | `docs/screenshots/brief.png` |

---

## Measured quality

Numbers below come from the automated suite over the full hand-reviewed fixture set
(21 request/expected pairs: websites, apps, design, copywriting and video requests,
heavily hedged requests, mixed-language text, a conflicting-scope request, an
8.8 KB truncation case and pure-vagueness inputs). They are asserted on every test
run and printed as `[measured]` lines in CI output.

| Metric (PRD §7 target) | Target | Measured | Test |
|---|---|---|---|
| Confirmed/Unclear quotes exactly matching the request | 100% | **100%** (0 drops on all 21 fixtures) | `guard.test.ts` |
| Confirmed findings that are correct | ≥ 95% | **100%** (106 true positives, 0 false positives) | `classifier.test.ts` |
| Expected Confirmed findings produced as Confirmed | ≥ 95% | **100%** | `classifier.test.ts` |
| Vague-term / hedged findings recalled as Unclear | ≥ 90% | **100%** | `classifier.test.ts` |
| Hedged statements wrongly left as Confirmed | < 5% | **0%** | `classifier.test.ts` |
| `review()` time on the longest fixture (8.8 KB) | < 1 s | **~1.5–2.2 ms** across local runs | `guard.test.ts` |

Engine defects found and fixed while measuring these numbers (Phase 7 fixture review):

- Hedge checks now scan only the finding's own sentence (±6 words), so an
  "Around 8 screens" clause no longer downgrades the budget and deadline of
  neighbouring sentences.
- Hedged figures captured inside a quote ("around £2,000") are now downgraded to
  Unclear with flag `hedged`; previously they stayed Confirmed with no flag.
- Rupee budgets (`₹40,000`, `INR 60,000`) now classify as Confirmed like any
  other currency.
- Bare-word feature matches ("video" inside "explainer video") and quantifier
  vague words ("some") no longer produce noise findings.
- Plain month deadlines ("by June") extract; hosting, revisions and
  definition-of-done statements now settle their own decision instead of
  always appearing as Missing.

---

## Key features

- **Classifier** — extracts deliverables, features, scope, dates, budget, responsibilities and technology constraints from a plain-text request, and labels each point Confirmed, Unclear or Missing.
- **Evidence guard** — every Confirmed and Unclear point quotes the client's exact words. Any finding whose quote does not match the original text is dropped before display, not silently kept.
- **Vague-term and hedge flagging** — words like "modern", "ASAP" and "something like" are flagged Unclear; details wrapped in hedges are downgraded from Confirmed.
- **Missing-decision detection** — checks for the eleven decisions every project needs (deliverable, size, features, deadline, budget, content owner, design direction, technology, hosting, revisions, definition of done) and lists any the client did not address.
- **Click-to-highlight** — selecting a finding highlights its phrase in the original text; selecting a highlighted phrase jumps to its finding.
- **Draft brief** — built only from Confirmed points; every unresolved field reads "To be confirmed". All fields are editable.
- **Deliverables checklist** — derived from confirmed scope and features, with unresolved items marked "To be confirmed". Items can be ticked, edited, added and removed.
- **Prioritised client questions** — one question per topic, ordered Ask first / Ask next / Can wait. Copy the entire list in one click.
- **Privacy by construction** — the text never leaves the browser tab. No backend, no analytics, no storage.

---

## Tech stack

| Layer | Choice |
|---|---|
| Framework | React 18 + TypeScript |
| Build tool | Vite |
| Styling | Plain CSS with CSS Modules (design tokens from `DESIGN.md`) |
| Icons | lucide-react |
| Fonts | @fontsource/inter, @fontsource/source-serif-4, @fontsource/jetbrains-mono |
| State | React `useReducer` + Context (no library) |
| Review engine | Hand-written TypeScript modules + JSON-like rule tables |
| Unit / integration tests | Vitest + React Testing Library |
| Accessibility checks | axe-core (via vitest-axe) + Lighthouse |
| End-to-end tests | Playwright (optional — one happy-path spec) |
| Lint / format | ESLint + Prettier |
| CI | GitHub Actions (lint, typecheck, test, build) |
| Hosting | Vercel or Netlify static hosting (GitHub Pages as fallback) |

No backend. No database. No third-party requests at runtime.

---

## Quick start

**Prerequisites:** Node.js 18 or later, npm 9 or later.

```bash
# 1. Clone the repository
git clone https://github.com/thehood/briefready.git
cd briefready

# 2. Install dependencies
npm install

# 3. (Optional) Copy the environment file and adjust values
cp .env.example .env

# 4. Start the development server
npm run dev

# 5. Open http://localhost:5173 in your browser
```

The app builds and runs with no `.env` file — every variable has a safe default in `src/config.ts`.

---

## Environment variables

All variables are **build-time only** and prefixed `VITE_`. They are public — do not put secrets here.

| Variable | Purpose | Default | Example |
|---|---|---|---|
| `VITE_MAX_INPUT_CHARS` | Maximum characters the review engine will process | `8000` | `10000` |
| `VITE_MIN_INPUT_CHARS` | Below this length the "too short" error is shown | `20` | `30` |
| `VITE_APP_VERSION` | Version string shown in the footer; set by CI from the git tag | `dev` | `1.0.0` |
| `VITE_BASE_PATH` | Base path for the app; change only when deploying to a sub-path | `/` | `/briefready/` |

Hosting credentials and deploy tokens belong in the host's secret store or GitHub Actions secrets — never in this file or the repository.

---

## Folder structure

```
briefready/
├── index.html                   Entry point (lang="en", root div)
├── src/
│   ├── main.tsx                 Mounts <App />, imports fonts and global CSS
│   ├── App.tsx                  Root provider and Home ↔ Review screen switch
│   ├── config.ts                All numeric limits and thresholds in one place
│   │
│   ├── engine/                  Pure TypeScript — no React, no DOM, no network
│   │   ├── index.ts             review(text): ReviewResult  (single public entry)
│   │   ├── types.ts             Finding, Span, Label, ReviewResult, BriefField …
│   │   ├── prepare.ts           Length cap and offset bookkeeping
│   │   ├── extract.ts           Rule-based phrase extraction
│   │   ├── classify.ts          Confirmed / Unclear / Missing assignment
│   │   ├── hedges.ts            Hedge and negation detection
│   │   ├── missing.ts           Standard decisions check (M7)
│   │   ├── guard.ts             Evidence guard — drops unmatched quotes (M5)
│   │   ├── brief.ts             Brief fields from Confirmed findings only (M9)
│   │   ├── checklist.ts         Checklist items (M10)
│   │   ├── questions.ts         Prioritised questions, one per topic (M11)
│   │   ├── format.ts            Plain-text copy formatters
│   │   └── rules/               Data tables — edit these to grow coverage
│   │       ├── decisions.ts
│   │       ├── patterns.ts
│   │       ├── vagueTerms.ts
│   │       ├── hedgeWords.ts
│   │       └── questionBank.ts
│   │
│   ├── state/                   App-wide reducer, context and selectors
│   ├── components/              Reusable UI pieces (Button, Badge, Modal …)
│   ├── features/                One folder per screen (home, review, brief …)
│   ├── layout/                  Navbar, Footer, PageShell, SkipLink
│   ├── hooks/                   useCopy, useTheme, useMediaQuery …
│   ├── styles/                  tokens.css, fonts.css, global.css, reducedMotion.css
│   └── utils/                   escape.ts, ids.ts, text.ts
│
├── tests/
│   ├── fixtures/requests/       20+ varied plain-text client requests
│   ├── fixtures/expected/       Hand-reviewed expected labels per fixture
│   ├── engine/                  guard, classifier, missing, brief, questions, format
│   ├── ui/                      HomeScreen, ReviewFlow, EditAndCopy, a11y
│   └── e2e/                     core-flow.spec.ts (Playwright, optional)
│
├── .github/workflows/ci.yml     Lint → typecheck → test → build on every push
├── .env.example                 Documented build-time variables
└── docs/                        Project documentation (PRD, ARCHITECTURE, DESIGN …)
```

---

## Available scripts

| Script | Command | What it does |
|---|---|---|
| Dev server | `npm run dev` | Starts Vite at `http://localhost:5173` with HMR |
| Production build | `npm run build` | Type-checks then outputs static files to `dist/` |
| Preview build | `npm run preview` | Serves the `dist/` folder locally to verify the build |
| Run all tests | `npm test` | Runs the full Vitest suite (engine + UI + accessibility) |
| Run tests (watch) | `npm run test:watch` | Vitest in watch mode for development |
| Run tests (coverage) | `npm run test:coverage` | Vitest with Istanbul coverage report |
| Lint | `npm run lint` | ESLint across `src/` and `tests/` |
| Format check | `npm run format:check` | Prettier dry-run (used in CI) |
| Format write | `npm run format` | Prettier auto-fix |
| Type check | `npm run typecheck` | `tsc --noEmit` with strict mode |
| E2E tests | `npm run test:e2e` | Playwright against the deployed URL (optional) |

> Commands are defined in `package.json` and all of `npm run lint`, `npm run typecheck`, `npm test` and `npm run build` exit 0 on the current tree.

---

## How to contribute

This project was built for **The Hood** hackathon (Round 2, 13 December 2026). The three named contributors are Suhrid Sinha, Abhay Singh and Tushar Sinha.

**Before writing code, read:**

1. `PRD.md` — what the product must do and why; the feature IDs (M1–M13) every task maps to
2. `AGENTS.md` — the rules every contributor (human or AI) must follow
3. `ARCHITECTURE.md` — folder structure, naming conventions, and definition of done
4. `DESIGN.md` — the binding UI design system; no token, colour or font may be added without updating this file first
5. `PLAN.md` — the step-by-step implementation roadmap; pick up the next unchecked task

**Workflow:**

1. Create a branch: `feat/short-name`, `fix/short-name` or `test/short-name`.
2. Make the smallest change that satisfies the requirement.
3. Ensure `npm run lint`, `npm run typecheck` and `npm test` all pass locally.
4. Confirm the change works in both light and dark mode; check keyboard navigation for any UI change.
5. Open a pull request with a short description of what changed and what to test.

**Commit format:** Conventional Commits — `feat(engine): add hedge detection`, `fix(ui): correct focus ring on mobile`.

**Adding a library:** State the library name, what it replaces, and why the existing stack cannot do it. Wait for the team to agree before installing.

---

## Round 3 improvements

Three concrete next steps, already designed in `PRD.md` (V2) and structurally prepared for:

1. **Contradiction check (V2-1).** Flag conflicting statements such as "one-page site" beside "ten sections with an online shop". The engine already surfaces both statements as separate Confirmed findings — the fixture `conflicting-scope.txt` exists precisely for this — so the work is one comparison pass over findings that share a decision type, plus an Unclear-style card that quotes both sides.
2. **Client-reply loop (V2-2).** Let the user paste the client's answers and re-run the review over the combined text, moving items from Unclear or Missing to Confirmed with a visible change history. The immutable `result` plus editable `draft` split in state was chosen to make this an additive change, not a rewrite.
3. **Question ranking by impact (V2-6).** Order the question list by how much each answer changes price or timeline (size, features and deadline first) instead of the fixed decision default. This is a weight column in `engine/rules/questionBank.ts`; every other layer already consumes priority from there.

---

## Disclosure

The following tools and libraries are used in this project and must be disclosed under the event rules:

React, Vite, TypeScript, lucide-react, Fontsource (Inter, Source Serif 4, JetBrains Mono), Vitest, React Testing Library, axe-core, Playwright, ESLint, Prettier, GitHub Actions, and any AI coding assistant used during development.

---

## License

This project is not yet licensed. License to be decided by the team after the event.

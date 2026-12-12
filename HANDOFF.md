# BriefReady — Agent Handoff

> Read this entire file before touching any code. It is the single source of current truth.
> Last updated: end of Phase 7 — MVP (M1–M13) complete, measured quality recorded.

---

## Product

**BriefReady** — paste a vague client request, get a structured brief, deliverables checklist,
and prioritised question list. 100% browser-only. No backend. No database. No external API calls.

**Team:** Thehood — Suhrid Sinha, Abhay Singh, Tushar Sinha.
**Deadline:** Sunday 13 December 2026, 10:00 AM IST.
**Workspace root:** `d:\Thehood`

---

## Source-of-truth priority (highest first — never override a higher file)

| # | File | Governs |
|---|---|---|
| 1 | `PRD.md` | Features M1–M13, goals, non-goals, user flows |
| 2 | `DESIGN.md` | Tokens, components, interaction rules, accessibility |
| 3 | `ARCHITECTURE.md` | Folder structure, data flow, tech stack, naming |
| 4 | `DATABASE.md` | Post-MVP only |
| 5 | `API.md` | Post-MVP only |

If any instruction conflicts with files 1–3, **stop and quote the conflict, then ask**.

Other docs: `PLAN.md`, `FEATURES.md`, `TESTING.md`, `AGENTS.md`, `SETUP.md`, `README.md`.

---

## Tech stack — DO NOT change without asking

React 18 + TypeScript strict mode | Vite 5 | Plain CSS Modules + tokens | lucide-react |
@fontsource (inter, source-serif-4, jetbrains-mono) | useReducer+Context | Vitest + RTL + vitest-axe |
ESLint flat config + Prettier | GitHub Actions CI

---

## CI commands — all must exit 0 before merging

```bash
npm run lint        # ESLint flat config — no --ext flag
npm run typecheck   # tsc --noEmit
npm test            # 150 tests, 16 files, all pass
npm run build       # ~208 kB JS bundle (~67 kB gzipped)
```

---

## Current test count

| File | Tests |
|---|---|
| `tests/smoke.test.ts` | 1 |
| `tests/config.test.ts` | 3 |
| `tests/engine/prepare.test.ts` | 7 |
| `tests/engine/extract.test.ts` | 8 |
| `tests/engine/guard.test.ts` | 29 |
| `tests/engine/classifier.test.ts` | 19 |
| `tests/engine/missing.test.ts` | 4 |
| `tests/engine/brief.test.ts` | 5 |
| `tests/engine/questions.test.ts` | 6 |
| `tests/engine/checklist.test.ts` | 5 |
| `tests/engine/format.test.ts` | 15 |
| `tests/ui/HomeScreen.test.tsx` | 14 |
| `tests/ui/ReviewFlow.test.tsx` | 10 |
| `tests/ui/EditAndCopy.test.tsx` | 10 |
| `tests/ui/QuotedEvidence.test.tsx` | 8 |
| `tests/ui/a11y.test.tsx` | 6 |
| **Total** | **150** |

(Automation note: the toast region also renders for copy success/failure and the
example loader; its status text is asserted in the UI suites.)

---

## Implementation status

### ✅ Phase 1 — Scaffold (complete)
### ✅ Phase 2 — Engine core (complete)
### ✅ Phase 3 — Home screen and findings view (complete)
### ✅ Phase 4 — Brief, questions and copy (complete)
### ✅ Phase 5 — Checklist, hedge flagging, edge cases (complete)
### ✅ Phase 6 — Notices, accessibility and polish (complete)
### ✅ Phase 7 — Fixture expansion and measurement (complete)

**Remaining before the deadline (operational, not code):**
push to `main`, let CI deploy, and run the PLAN §7.4 private-window end-to-end
check (Flow A, Flow B, offline after load). All three team members must have
commits visible on `main`.

---

## Measured quality (PRD §7 targets vs actual)

Captured from `[measured]` lines the suite prints; asserted on every run:

| Metric | Target | Measured |
|---|---|---|
| Quotes exactly matching the request | 100% | 100% (0 drops, 21 fixtures) |
| Confirmed precision | ≥ 95% | 100% (106 TP / 0 FP) |
| Confirmed sensitivity | ≥ 95% | 100% |
| Vague/hedged recall as Unclear | ≥ 90% | 100% |
| Hedged left as Confirmed | < 5% | 0% |
| `review()` on longest fixture (8.8 KB) | < 1 s | ~1.5 ms |

---

## What exists

### Engine (`src/engine/`)

```
index.ts       review(text): ReviewOutcome — the only public entry. Never throws.
types.ts       Candidate now carries decision_type_id from its pattern group
prepare.ts     normalise + cap to MAX_INPUT_CHARS
extract.ts     regex → Candidate[] (quote, start, end, category, decision_type_id)
classify.ts    Confirmed/Unclear per category; uses Candidate.decision_type_id
hedges.ts      vague-term scan + sentence-scoped hedge downgrade (±6 words)
guard.ts       drops findings where slice(start,end) !== quote
missing.ts     Missing findings for uncovered decisions
brief.ts       11 BriefField[] from Confirmed findings only
checklist.ts   confirmed + to_be_confirmed checklist items
questions.ts   one question per decision, ask_first → ask_next → can_wait
format.ts      formatBrief / formatChecklist / formatQuestions
rules/decisions.ts     11 DecisionType objects
rules/patterns.ts      12 pattern groups (see below)
rules/questionBank.ts  11 QuestionTemplate objects
rules/vagueTerms.ts    requirement descriptors only — quantifier fillers removed
rules/hedgeWords.ts    close + sentence hedges; should/could/would excluded
```

`rules/patterns.ts` groups: deliverable, feature, scope_quantity, date, budget,
responsibility, technology, **hosting**, **revisions**, **definition_of_done**,
**design_direction**, exclusion. The last four settle their own decision types —
that is why `Candidate.decision_type_id` exists (a category alone cannot say
whether "hosted on our VPS" settles technology or hosting).

Key pattern rules learned the hard way:

- Context verbs ("must use", "built with") must be followed by a known
  technology name, or they harvest junk like "prefer something".
- Currency-mark alternatives must list `₹ INR Rs` alongside £/$/€, and the
  classify-time `HAS_CURRENCY_FIGURE` must list them too.
- Longest-first alternation order matters: `react\s+native` before `react`.
- Budget patterns always require a currency mark so page counts never read as money.

### State (`src/state/`)

```
types.ts       AppState + 24 actions
reducer.ts     all state transitions
AppContext.tsx AppProvider, useAppState, useAppDispatch
selectors.ts   labelCounts, verifiedMessage, selectedQuestionCount, openChecklistCount
```

Same `AppState` shape as ARCHITECTURE.md §5.1. `result` stays immutable; edits go to `draft`.

### Components (`src/components/`)

```
Button/ Badge/ Card/ Checkbox/ TextArea/ EditableField/ Tabs/ Modal/ Toast/
Notice/ Spinner/ Skeleton/ EmptyState/ Icon.tsx
FindingCard/ SummaryCard/ BriefFieldCard/ QuestionCard/
```

`Toast/` includes `ToastProvider` + `useToast` (queue of up to 3; success/info
auto-dismiss after 2 s, error toasts persist). `TextArea/` follows DESIGN §5.2:
client's words in Source Serif 4, mono counter with 90% warning and 100%
error states, token-only focus styling. `Badge/` priority tiers follow
DESIGN §2.5 (Ask first = filled primary, Ask next = secondary outline, Can wait
= neutral — never status colors). `FindingCard/` carries status by left-border
SHAPE (solid / dashed / dotted) and lifts on hover; `OriginalRequestPanel`
marks use solid success and dashed warning underlines with a primary selected
state (§2.5).

### Layout (`src/layout/`)

```
PageShell.tsx   header + main#main-content + footer; responsive padding tokens
Navbar.tsx      wordmark + privacy pill (opens privacy modal) + theme toggle
Footer.tsx      "Labels are suggestions — check each one."
SkipLink.tsx    first focusable element, skip to main
```

### Hooks (`src/hooks/`)

```
useTheme.ts          prefers-color-scheme + session data-theme, nothing stored
useFocusOnMount.ts   moves focus to the new h1 on screen change
useCopy.ts           clipboard write → "Copied" 2s + live announce, or fallback modal
useLiveAnnounce.ts   polite/assertive regions, initLiveRegions() in main.tsx
useMediaQuery.ts     DESIGN.md breakpoints; drives the mobile collapsible original panel
```

### Features

```
features/home/         HomeScreen (example-load toast, privacy helper), exampleRequests
features/review/       ReviewScreen (announces review counts), OriginalRequestPanel
                       (mobile show/hide, desktop sticky scroll, "Not reviewed"
                       truncation divider), FindingsTab (h2 group headings),
                       MissingTable, useSelection
features/brief/        BriefTab + Copy brief
features/checklist/    ChecklistTab (tick/edit/add/remove + undo) + Copy checklist
features/questions/    QuestionsTab (h2 tier headings) + CopyBar
features/notices/      PrivacyModal, ReplaceEditsModal, FirstReviewNotice
                       (session-once honesty notice, DISMISS_FIRST_NOTICE)
```

### Tests (`tests/`)

21 fixture request/expected pairs in `tests/fixtures/`, spanning websites,
React Native apps, design/logo, copywriting, video, e-commerce, detailed
all-decisions, heavily hedged, mixed-language, availability-only, conflicting
scope, minimal-vague and an 8.8 KB truncation case. Engine suites assert the
slice invariant, evidence-guard drops, label precision/sensitivity/recall,
hedged-left-as-Confirmed, missing-decision sets, copy formatting and timing.
UI suites cover Flow A, Flow B, quoted evidence, privacy notices and axe
accessibility in both themes. Expected files enumerate every confirmed and
unclear finding, so precision is measured strictly in both directions.

---

## Critical rules

### Engine boundary
`src/engine/` imports nothing from `components/`, `features/`, `state/`, or `hooks/`.
No DOM. No network. No `Date`. No randomness.

### CSS
Only `var(--token-name)` from `src/styles/tokens.css`. No raw hex. No raw px outside scale.
Fonts: `--font-ui` (Inter) for UI text, `--font-client` (Source Serif 4) for quotes.

### Accessibility
Every interactive element: keyboard reachable, visible focus ring, correct ARIA roles.
Heading levels must not skip (h1 → h2 inside tab panels; axe enforces it).
Never `dangerouslySetInnerHTML` (ESLint bans it).

### Fixtures are ground truth
Never regenerate expected JSONs from engine output without review. The Phase 7
workflow was: dump engine findings per fixture, review every line by hand, fix
the engine where the label was wrong, then record the reviewed output.

### Clipboard mocking in tests
Use `vi.spyOn(navigator.clipboard, "writeText")` — NOT `Object.defineProperty`.

### `__dirname` in test files
Vitest runs ESM. Use the `fileURLToPath(import.meta.url)` pattern.

### Tab state in ReviewScreen
`ReviewScreen` uses local `useState<LocalTab>` for the active tab (includes `"decisions"`
which is not in the reducer's `activeTab` union). Non-"decisions" tabs are also synced to
the reducer via `SET_TAB`. This is intentional.

---

## Mistakes made — do not repeat

1. **Regex patterns missing plural `s`** — always add `s?` for nouns in patterns.
2. **Budget pattern matching scope quantities** — currency symbol must be required.
3. **`blog` matching as a feature from an exclusion** — features need context words.
4. **Missing `@types/node`** — it's in devDependencies + `tsconfig.json "types": ["node"]`.
5. **Curly quotes in TS strings** — use single quotes inside double-quoted string literals.
6. **ESLint `--ext` flag** — flat config, do not add `--ext`.
7. **`Object.defineProperty` for clipboard mocks** — use `vi.spyOn` instead.
8. **`window.matchMedia` missing in jsdom** — global stub in `tests/setup.ts`.
9. **`__dirname` in ESM test files** — use `fileURLToPath(import.meta.url)` pattern.
10. **Tab "decisions" not in reducer union** — tracked in local `useState` in ReviewScreen.
11. **Hedge proximity spanning sentences** — a ±80-char window let "Around 8 screens"
    downgrade the budget and deadline findings of neighbouring sentences. Hedge checks
    are sentence-scoped (±6 words) now.
12. **Hedge words inside the quote itself ignored** — "around £2,000" stayed Confirmed
    with no flag until the quote text was included in the hedge window.
13. **Sentence-level modal hedges too broad** — "should/could/would" downgraded polite
    requirements ("the site should have a contact form"). They are excluded from
    `HEDGE_WORDS_SENTENCE`.
14. **Currency lists duplicated in two places** — extraction patterns and
    `classify.ts HAS_CURRENCY_FIGURE` must list the same currencies (₹/INR/Rs cost a
    bug when only one side knew them).
15. **Bare-word pattern alternatives** — "video" alone matched inside "explainer video"
    and "some" became a standalone vague finding. Alternatives must name a thing, and
    vague terms must be requirement descriptors.
16. **Optional regex groups silently required** — `(?:end\s+of\s+|mid[-\s]?)` without a
    trailing `?` broke plain "by June". Optional groups need the `?`.
17. **Expected files that enumerate only some findings** — precision looked fine while
    unlisted confirmed quotes went unpenalised. Expected files must list every confirmed
    and unclear finding; the strict metrics in `classifier.test.ts` depend on it.

---

## Upcoming doc creation triggers

| Doc | Create when |
|---|---|
| `DEBUGGING.md` | Still pending — create when the next engine bug needs a written diagnosis workflow |
| `AUTH_SECURITY.md` | Post-MVP server phase (not in MVP) |
| `MCP.md` | First external service (not in MVP) |
| `INTEGRATIONS.md` | L-3 or L-5 scope confirmed (not in MVP) |

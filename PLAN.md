# BriefReady: PLAN.md — Implementation Roadmap

| | |
|---|---|
| **Product** | BriefReady |
| **Team** | Thehood (Suhrid Sinha, Abhay Singh, Tushar Sinha) |
| **Sources** | `PRD.md`, `ARCHITECTURE.md`, `DESIGN.md` |
| **Deadline** | Sunday 13 December 2026, 10:00 AM IST |
| **Status** | v1.0 — MVP (M1–M13) only |

---

## How to read this plan

- **Each task fits in 1–2 hours.** If a task feels longer, split it.
- **Dependencies** are written as `needs: Px.y` where P is the phase number and y is the task number within it.
- **Vertical slices:** every phase ends with a runnable, deployable app — not a half-finished layer.
- **Cut line (PRD §4):** if time runs short, cut in this order: Phase 6 polish → Phase 5 example loader details → M8 reverse selection. Never cut M3, M4, M5, M9, M11, M12.
- **Checkboxes** are for the team to tick as work is merged into `main`.

---

## Phase 1 — Scaffold and deploy

**Goal:** A blank page is live at a public HTTPS URL. CI runs on every push. All three team members can clone, run and push.

---

- [x] **1.1 — Initialise the project**
  - **What:** `npm create vite@latest briefready -- --template react-ts`. Add `tsconfig.json` with `strict: true`. Add `.gitignore`, `.env.example`, `README.md` stub.
  - **Files:** `package.json`, `tsconfig.json`, `vite.config.ts`, `.gitignore`, `.env.example`, `index.html`
  - **Verify:** `npm run dev` starts at `http://localhost:5173` with no errors. `npm run build` produces a `dist/` folder.

- [x] **1.2 — Add ESLint and Prettier** *(needs: 1.1)*
  - **What:** Install `eslint`, `@typescript-eslint/eslint-plugin`, `eslint-plugin-react-hooks`, `eslint-plugin-jsx-a11y`, `prettier`. Add `eslint.config.js` and `.prettierrc` with the settings from `ARCHITECTURE.md §7.2`. Ban `dangerouslySetInnerHTML` in ESLint config.
  - **Files:** `eslint.config.js`, `.prettierrc`, `package.json`
  - **Verify:** `npm run lint` and `npm run format:check` exit 0 on the starter files.

- [x] **1.3 — Add Vitest** *(needs: 1.1)*
  - **What:** Install `vitest`, `@testing-library/react`, `@testing-library/user-event`, `vitest-axe`, `jsdom`. Add `vitest.config.ts`. Write one smoke test: `expect(1 + 1).toBe(2)`.
  - **Files:** `vitest.config.ts`, `tests/smoke.test.ts`, `package.json`
  - **Verify:** `npm test` passes.

- [x] **1.4 — Set up GitHub Actions CI** *(needs: 1.2, 1.3)*
  - **What:** Create `.github/workflows/ci.yml` with four sequential jobs: lint → typecheck (`tsc --noEmit`) → test → build. Use `actions/setup-node@v4` with Node 18.
  - **Files:** `.github/workflows/ci.yml`
  - **Verify:** Push to a branch; all four CI jobs go green.

- [ ] **1.5 — Deploy the blank page** *(needs: 1.4)*
  - **What:** Connect the repository to Vercel or Netlify. Set `VITE_BASE_PATH` if needed. Record the live URL in `README.md`.
  - **Files:** `README.md`, host dashboard settings
  - **Verify:** Open the live URL in a private browser window; the blank React page loads. CI deploys automatically on push to `main`.

- [x] **1.6 — Add design tokens and fonts** *(needs: 1.1)*
  - **What:** Install `@fontsource/inter`, `@fontsource/source-serif-4`, `@fontsource/jetbrains-mono`. Copy the CSS custom properties from `DESIGN.md §4.8` verbatim into `src/styles/tokens.css` (light + dark + `data-theme`). Add `src/styles/fonts.css`, `src/styles/global.css` (reset, focus ring, body), `src/styles/reducedMotion.css`. Import all four in `src/main.tsx`.
  - **Files:** `src/styles/tokens.css`, `src/styles/fonts.css`, `src/styles/global.css`, `src/styles/reducedMotion.css`, `src/main.tsx`, `package.json`
  - **Verify:** Dev page background changes to `--color-bg`. Inter renders as the body font. No raw HEX in any CSS file.

- [x] **1.7 — Add `src/config.ts` and `lucide-react`** *(needs: 1.1)*
  - **What:** Create `src/config.ts` with `MAX_INPUT_CHARS`, `MIN_INPUT_CHARS`, `APP_VERSION` read from `import.meta.env`. Install `lucide-react`. Create `src/components/Icon.tsx` as a typed wrapper (size prop, `aria-hidden` default).
  - **Files:** `src/config.ts`, `src/components/Icon.tsx`, `package.json`
  - **Verify:** `import { MAX_INPUT_CHARS } from './config'` resolves to 8000 in a test.

### Phase 1 — Definition of Done

- [x] `npm run dev`, `npm run build`, `npm run lint`, `npm run typecheck`, `npm test` all pass locally.
- [ ] CI pipeline is green on `main`.
- [ ] Live URL opens in a private browser window and shows a page (even if blank).
- [ ] All three team members have made at least one commit on `main`.
- [x] `tokens.css` contains every token from `DESIGN.md §4.8`. No raw HEX anywhere.

---

## Phase 2 — Engine core (M3, M4, M5)

**Goal:** The review engine can take a text string and return a `ReviewResult` with Confirmed and Unclear findings, each with an exact quote that passes the evidence guard. No UI yet — verified by tests only.

---

- [x] **2.1 — Engine types** *(needs: 1.7)*
  - **What:** Create `src/engine/types.ts` with `Label`, `Category`, `Flag`, `Span`, `Finding`, `BriefField`, `ChecklistItem`, `Question`, `ReviewResult` exactly as described in `ARCHITECTURE.md §3`. All fields nullable where appropriate.
  - **Files:** `src/engine/types.ts`
  - **Verify:** `tsc --noEmit` passes. Import the types in a test file without errors.

- [x] **2.2 — `prepare.ts`: input normalisation** *(needs: 2.1)*
  - **What:** Implement `prepare(text: string): PreparedInput`. Cap to `MAX_INPUT_CHARS`, record `truncatedAt`, normalise line endings. Return `{ text, truncatedAt }`.
  - **Files:** `src/engine/prepare.ts`
  - **Verify:** `prepare('a'.repeat(9000)).truncatedAt` equals 8000. `prepare('hello').truncatedAt` is null.

- [x] **2.3 — First rule set: patterns and decisions** *(needs: 2.1)*
  - **What:** Populate `src/engine/rules/decisions.ts` with all 11 decision types from `DATABASE.md §011_reference_data.sql` (deliverable, size, features, deadline, budget, content_owner, design_direction, technology, hosting, revisions, definition_of_done). Populate `src/engine/rules/patterns.ts` with regex patterns for each category (deliverable, feature, scope_quantity, date, budget, responsibility, technology_constraint, exclusion). Start with 3–5 patterns per category; expand in Phase 7.
  - **Files:** `src/engine/rules/decisions.ts`, `src/engine/rules/patterns.ts`
  - **Verify:** Each pattern in `patterns.ts` matches at least one phrase in `tests/fixtures/requests/` (write 3 fixture files now).

- [x] **2.4 — `extract.ts`: candidate phrase extraction** *(needs: 2.2, 2.3)*
  - **What:** Implement `extract(text: string): Candidate[]`. Run each pattern against the text, record `{ quote, start, end, category }`. Use `Array.from` for offset counting to handle multi-byte characters correctly (see `DATABASE.md §7`).
  - **Files:** `src/engine/extract.ts`
  - **Verify:** `extract('I need a 5 page website')` returns a candidate with `quote: '5 page'` and correct `start`/`end`. Test with an emoji before the target phrase.

- [x] **2.5 — `classify.ts`: Confirmed / Unclear assignment** *(needs: 2.4)*
  - **What:** Implement `classify(candidates: Candidate[]): ClassifiedFinding[]`. Confirmed if the category pattern is specific (date with a number, budget with a figure); Unclear if the phrase is present but ambiguous. Return label per candidate.
  - **Files:** `src/engine/classify.ts`
  - **Verify:** `classify` returns `confirmed` for `"5 page website"` and `unclear` for `"modern design"`.

- [x] **2.6 — `guard.ts`: evidence guard (M5)** *(needs: 2.5)*
  - **What:** Implement `guard(findings: ClassifiedFinding[], original: string): GuardResult`. For each finding assert `original.slice(start, end) === quote` exactly. Drop failures, count them in `droppedCount`.
  - **Files:** `src/engine/guard.ts`, `tests/engine/guard.test.ts`
  - **Verify:** `guard.test.ts` — a finding with a deliberately wrong `end` is dropped. A finding with the exact slice passes. `droppedCount` increments correctly.

- [x] **2.7 — `engine/index.ts`: wire the pipeline** *(needs: 2.2–2.6)*
  - **What:** Implement `review(text: string): ReviewResult`. Call prepare → extract → classify → guard in sequence. Return `{ ok: true, result }` or `{ ok: false, error }`. Do not throw across the boundary.
  - **Files:** `src/engine/index.ts`
  - **Verify:** `review('I need a 5 page website for my bakery')` returns `ok: true` with at least one confirmed finding. `review('')` returns `ok: false`. Engine imports nothing from `components/`, `features/`, `state/`, or `hooks/`.

- [x] **2.8 — Write first fixture batch** *(needs: 2.7)*
  - **What:** Add 5 fixture files to `tests/fixtures/requests/` and their expected outputs to `tests/fixtures/expected/`. Cover: a typical website request, a very short request, a request with a budget and deadline, a heavily hedged request, and a request with no recognisable details. Write `tests/engine/classifier.test.ts` asserting label precision ≥ 95% across the batch.
  - **Files:** `tests/fixtures/requests/*.txt`, `tests/fixtures/expected/*.json`, `tests/engine/classifier.test.ts`
  - **Verify:** `npm test` passes. `guard.test.ts` asserts 100% quote match on all five fixtures.

### Phase 2 — Definition of Done

- [x] `review(text)` returns a `ReviewResult` for all five fixture inputs.
- [x] `guard.test.ts` passes on every fixture — zero dropped findings from valid input.
- [x] `classifier.test.ts` shows ≥ 95% Confirmed precision on the five fixtures.
- [x] Engine directory imports nothing outside `src/engine/`. Confirmed by a grep in CI.
- [x] `tsc --noEmit` passes with strict mode on.

---

## Phase 3 — Home screen and findings view (M1, M2, M8)

**Goal:** A user can paste text, press Review, and see findings beside the original text with click-to-highlight working. The app is live and usable end-to-end for the core flow.

---

- [x] **3.1 — App state: reducer and context** *(needs: 2.7)*
  - **What:** Implement `src/state/types.ts` (`AppState`, `Action`), `src/state/reducer.ts` with all 24 actions from `ARCHITECTURE.md §5.2`, `src/state/AppContext.tsx` (`useAppState`, `useAppDispatch` hooks), `src/state/selectors.ts` (label counts, `hasMore`, verified message).
  - **Files:** `src/state/types.ts`, `src/state/reducer.ts`, `src/state/AppContext.tsx`, `src/state/selectors.ts`
  - **Verify:** Unit test: dispatch `SET_INPUT('hello')` → `state.input === 'hello'`. Dispatch `REVIEW_START` → `state.status === 'loading'`.

- [x] **3.2 — Base UI components: Button, Badge, Card** *(needs: 1.6)*
  - **What:** Implement `src/components/Button/` (primary, secondary, ghost variants), `src/components/Badge/` (Confirmed, Unclear, Missing, Verified, priority, count variants), `src/components/Card/` (base card). Each has its own `.module.css` using only design tokens.
  - **Files:** `src/components/Button/`, `src/components/Badge/`, `src/components/Card/`
  - **Verify:** Visual check in dev — all three variants render in light and dark mode. No raw HEX in any CSS.

- [x] **3.3 — Layout: PageShell, Navbar, Footer, SkipLink** *(needs: 3.2)*
  - **What:** Implement `src/layout/PageShell.tsx` (landmarks: `header`, `main`, `footer`; max-width; padding), `src/layout/Navbar.tsx` (wordmark, privacy pill, theme toggle), `src/layout/Footer.tsx` (honesty note), `src/layout/SkipLink.tsx`. Wire `useTheme` hook.
  - **Files:** `src/layout/`, `src/hooks/useTheme.ts`
  - **Verify:** Skip link is the first focusable element. Theme toggle switches `data-theme` attribute on `<html>`. Footer reads "Labels are suggestions — check each one."

- [x] **3.4 — TextArea component and Home screen (M1)** *(needs: 3.1, 3.3)*
  - **What:** Implement `src/components/TextArea/` (character counter, error state, `aria-describedby`). Implement `src/features/home/HomeScreen.tsx`: one textarea, Review button, "Try an example" link. Wire `SET_INPUT`, `INPUT_ERROR`, `LOAD_EXAMPLE`, `REVIEW_START` actions. Load example from `src/features/home/exampleRequests.ts` (write 2 examples).
  - **Files:** `src/components/TextArea/`, `src/features/home/HomeScreen.tsx`, `src/features/home/exampleRequests.ts`
  - **Verify:** Empty submit shows inline error. Too-short submit shows error. Example loads text. Review with valid text dispatches `REVIEW_START`. UI test: `HomeScreen.test.tsx` passes.

- [x] **3.5 — `App.tsx`: screen switch** *(needs: 3.1, 3.4)*
  - **What:** Implement `src/App.tsx`. Wrap with `AppContext`. Switch between `HomeScreen` and `ReviewScreen` based on `state.screen`. Add `useFocusOnMount` hook that moves focus to the new `h1` on screen change. Add root error boundary showing "Something went wrong. Your text has not left this browser. Reload to start again."
  - **Files:** `src/App.tsx`, `src/hooks/useFocusOnMount.ts`
  - **Verify:** Pressing Review navigates to the review screen. Focus moves to the review `h1`. Refreshing the page returns to Home.

- [x] **3.6 — FindingCard and SummaryCard** *(needs: 3.2)*
  - **What:** Implement `src/components/FindingCard/` (label badge, category, quote block in Source Serif 4, flag indicator). Implement `src/components/SummaryCard/` (confirmed/unclear/missing counts, "All N quotes verified" badge).
  - **Files:** `src/components/FindingCard/`, `src/components/SummaryCard/`
  - **Verify:** FindingCard renders all three label variants with correct token colours. Quote block uses `--font-serif`.

- [x] **3.7 — OriginalRequestPanel with highlights (M2, M8)** *(needs: 3.1, 3.6)*
  - **What:** Implement `src/features/review/OriginalRequestPanel.tsx`. Split the original text at finding offsets and render text nodes inside `<mark>` elements. Memoise. Apply `selected` CSS class to the mark whose finding id matches `state.selectedFindingId`. On mark click, dispatch `SELECT_FINDING(id)`. On Escape, dispatch `CLEAR_SELECTION`. Implement `src/features/review/useSelection.ts`.
  - **Files:** `src/features/review/OriginalRequestPanel.tsx`, `src/features/review/useSelection.ts`
  - **Verify:** Clicking a FindingCard highlights its mark in the original panel. Clicking the mark selects the card. Escape clears both. No `dangerouslySetInnerHTML` anywhere (confirmed by ESLint).

- [x] **3.8 — FindingsTab, MissingTable, ReviewScreen shell (M3, M7)** *(needs: 3.1, 3.6, 3.7)*
  - **What:** Implement `src/features/review/FindingsTab.tsx` (confirmed/unclear groups, missing section). Implement `src/features/review/MissingTable.tsx` (11 standard decisions, check/question column). Implement `src/features/review/ReviewScreen.tsx` (two-panel layout: original left, tabs right; Skeleton during loading; error banner with "Try again"). Wire `REVIEW_SUCCESS` and `REVIEW_FAILURE`.
  - **Files:** `src/features/review/ReviewScreen.tsx`, `src/features/review/FindingsTab.tsx`, `src/features/review/MissingTable.tsx`, `src/components/Spinner/`, `src/components/Skeleton/`, `src/components/Notice/`
  - **Verify:** Flow A end-to-end: paste → Review → see findings beside original text with correct labels. `ReviewFlow.test.tsx` passes.

### Phase 3 — Definition of Done

- [ ] Flow A works end-to-end on `localhost` and on the live URL: paste → Review → findings visible.
- [x] Click-to-highlight works in both directions. Escape clears selection.
- [x] Summary card shows correct label counts and "All N quotes verified".
- [x] Missing decisions table shows all 11 rows.
- [x] Error boundary catches a thrown error and shows the safe message.
- [x] `npm test` passes including `HomeScreen.test.tsx` and `ReviewFlow.test.tsx`.
- [ ] Live URL updated and tested in a private window.

---

## Phase 4 — Brief, questions and copy (M9, M11, M12)

**Goal:** The user can open the Brief tab and Questions tab, edit any field, and copy the result as plain text. Flow B works end-to-end. This completes the irreducible core the judges need to see.

---

- [x] **4.1 — `missing.ts`: Missing findings for unaddressed decisions** *(needs: 2.7)*
  - **What:** Implement `src/engine/missing.ts`. Compare surviving findings' `decision_type` codes against the full 11-decision list. For each missing decision, create a Finding with `label: 'missing'`, `decision_type_id` set, and no quote fields (as per `DATABASE.md §findings` constraints).
  - **Files:** `src/engine/missing.ts`, `tests/engine/missing.test.ts`
  - **Verify:** A request that mentions only `deliverable` and `deadline` returns 9 Missing findings. `missing.test.ts` passes.

- [x] **4.2 — `brief.ts`: build brief fields (M9)** *(needs: 4.1)*
  - **What:** Implement `src/engine/brief.ts`. For each of the 11 decision types, create a `BriefField`. If a Confirmed finding exists for that decision, `value` = `finding.quote`; otherwise `value = null` ("To be confirmed"). Assert every non-null value traces to a Confirmed finding.
  - **Files:** `src/engine/brief.ts`, `tests/engine/brief.test.ts`
  - **Verify:** `brief.test.ts` — no brief field has a non-null value without a Confirmed source finding.

- [x] **4.3 — `questions.ts`: build prioritised questions (M11)** *(needs: 4.1)*
  - **What:** Implement `src/engine/questions.ts`. For each Unclear or Missing finding, generate one question using `src/engine/rules/questionBank.ts`. Assign priority from the decision type's default (`ask_first` / `ask_next` / `can_wait`). One question per decision topic maximum.
  - **Files:** `src/engine/questions.ts`, `src/engine/rules/questionBank.ts`, `tests/engine/questions.test.ts`
  - **Verify:** `questions.test.ts` — no two questions share the same `decision_type` code. Priority order is ask_first → ask_next → can_wait.

- [x] **4.4 — `format.ts`: plain-text copy formatters (M12)** *(needs: 4.2, 4.3)*
  - **What:** Implement `src/engine/format.ts` with three functions: `formatBrief(fields)`, `formatChecklist(items)`, `formatQuestions(questions, greetingText)`. Output is plain text suitable for pasting into email or a document.
  - **Files:** `src/engine/format.ts`, `tests/engine/format.test.ts`
  - **Verify:** `formatQuestions` output includes the greeting, numbered questions grouped by priority, only `is_selected: true` items included.

- [x] **4.5 — Wire `brief.ts`, `questions.ts` into `engine/index.ts`** *(needs: 4.2, 4.3)*
  - **What:** Update `review()` to call `missing`, `brief`, `questions` after the guard step. Include `briefFields`, `checklistItems` (stub — full implementation in Phase 5), and `questions` in `ReviewResult`.
  - **Files:** `src/engine/index.ts`
  - **Verify:** `review('I need a 5 page website for my bakery')` returns non-empty `briefFields` and `questions` arrays.

- [x] **4.6 — EditableField component** *(needs: 3.2)*
  - **What:** Implement `src/components/EditableField/`. Shows value or "To be confirmed" placeholder. On click, becomes a `<textarea>` or `<input>`. Saves on blur or Enter. Dispatches the appropriate edit action.
  - **Files:** `src/components/EditableField/`
  - **Verify:** Click to edit, type, blur — the state updates. "To be confirmed" placeholder is visually distinct (dashed outline, muted text per `DESIGN.md §4`).

- [x] **4.7 — Tabs component** *(needs: 3.2)*
  - **What:** Implement `src/components/Tabs/` with `role="tablist"`, arrow-key navigation, `aria-selected`. Four tabs: Findings, Brief, Checklist, Questions.
  - **Files:** `src/components/Tabs/`
  - **Verify:** Arrow keys move between tabs. Tab/Shift-Tab moves to/from the tab panel. Active tab dispatches `SET_TAB`.

- [x] **4.8 — BriefTab (M9, M12)** *(needs: 4.5, 4.6, 4.7)*
  - **What:** Implement `src/features/brief/BriefTab.tsx`. Render `draft.briefFields` as `BriefFieldCard` components, each wrapping an `EditableField`. Dispatch `EDIT_BRIEF_FIELD` on change. Add "Copy brief" button using `useCopy`.
  - **Files:** `src/features/brief/BriefTab.tsx`, `src/components/BriefFieldCard/`, `src/hooks/useCopy.ts`
  - **Verify:** Fields show confirmed values or "To be confirmed". Editing a field updates `state.draft.briefFields` and sets `hasEdits: true`. Copy button puts plain text on the clipboard (or shows the fallback modal).

- [x] **4.9 — QuestionCard and QuestionsTab (M11, M12)** *(needs: 4.5, 4.6, 4.7)*
  - **What:** Implement `src/components/QuestionCard/` (priority badge, editable text, toggle checkbox, remove button). Implement `src/features/questions/QuestionsTab.tsx` with questions grouped by priority tier. Add `CopyBar.tsx` with "Copy selected questions" button and question count. Wire `TOGGLE_QUESTION`, `EDIT_QUESTION`, `REMOVE_QUESTION`, `EDIT_GREETING` actions.
  - **Files:** `src/features/questions/QuestionsTab.tsx`, `src/features/questions/CopyBar.tsx`, `src/components/QuestionCard/`
  - **Verify:** Copy produces the greeting + numbered questions. Deselecting a question removes it from the copy. Editing question text updates the draft.

- [x] **4.10 — Toast, Modal, copy fallback** *(needs: 4.8)*
  - **What:** Implement `src/components/Toast/` (queue of up to 3, polite live region). Implement `src/components/Modal/` (`dialog`, `alertdialog`, bottom-sheet on mobile). Implement copy fallback: on clipboard failure, open a modal with the text in a read-only selectable `<textarea>`.
  - **Files:** `src/components/Toast/`, `src/components/Modal/`
  - **Verify:** Clipboard success → "Copied" toast for 2 s. Clipboard failure (simulate by revoking permission) → modal with selectable text.

- [x] **4.11 — Re-run warning modal (Flow D)** *(needs: 4.10, 3.5)*
  - **What:** When Review is pressed with `state.hasEdits === true`, open `ReplaceEditsModal` (`alertdialog`). "Keep my edits" closes it. "Replace and review again" dispatches `REVIEW_START`.
  - **Files:** `src/features/notices/ReplaceEditsModal.tsx`
  - **Verify:** `EditAndCopy.test.tsx` — edit a field, press Review, modal appears. Both buttons work correctly.

### Phase 4 — Definition of Done

- [x] Flow B works end-to-end: review → edit brief → copy → paste into another app.
- [x] All 11 brief fields render; Confirmed fields show the client's quote; unconfirmed show "To be confirmed".
- [x] Questions are grouped by priority; copy produces correctly formatted plain text with greeting.
- [x] Editing any field sets `hasEdits: true`. Re-run shows the warning modal.
- [x] `EditAndCopy.test.tsx` passes. `brief.test.ts` and `questions.test.ts` pass.
- [ ] Live URL demonstrates the full core workflow without a walkthrough.

---

## Phase 5 — Checklist, vague/hedge flagging, edge cases (M6, M10, Flow D)

**Goal:** All 13 MVP features are implemented. The product handles empty input, very short input, very long input, and re-runs correctly.

---

- [x] **5.1 — `hedges.ts`: vague-term and hedge flagging (M6)** *(needs: 2.5)*
  - **What:** Implement `src/engine/hedges.ts`. Populate `src/engine/rules/vagueTerms.ts` and `src/engine/rules/hedgeWords.ts` from `PRD.md M6` examples (modern, simple, ASAP, quickly, maybe, something like, about, around, perhaps). Downgrade a Confirmed finding to Unclear if a hedge word is within N words of the quote. Flag `vague_term` or `hedged` on the finding.
  - **Files:** `src/engine/hedges.ts`, `src/engine/rules/vagueTerms.ts`, `src/engine/rules/hedgeWords.ts`
  - **Verify:** `"something modern"` → flag `vague_term`, label `unclear`. `"about 5 pages"` → flag `hedged`, label `unclear`. No Confirmed finding has a non-null `flag` (enforced by `DATABASE.md §findings_flag_never_confirmed`).

- [x] **5.2 — Wire hedges into the engine pipeline** *(needs: 5.1, 2.7)*
  - **What:** Call `hedges()` between `classify` and `guard` in `engine/index.ts`. Update `classify.test.ts` to cover hedge downgrade and vague flagging cases.
  - **Files:** `src/engine/index.ts`, `tests/engine/classifier.test.ts`
  - **Verify:** `classifier.test.ts` — ≥ 90% of listed vague terms are flagged. < 5% of hedged statements left as Confirmed.

- [x] **5.3 — `checklist.ts`: build checklist items (M10)** *(needs: 4.1)*
  - **What:** Implement `src/engine/checklist.ts`. Derive items from Confirmed `deliverable`, `feature` and `scope_quantity` findings. Add "To be confirmed" items for unresolved deliverable/feature decisions.
  - **Files:** `src/engine/checklist.ts`, `tests/engine/checklist.test.ts`
  - **Verify:** Confirmed scope findings become `status: 'confirmed'` items. Missing deliverable/feature decisions produce `status: 'to_be_confirmed'` items.

- [x] **5.4 — ChecklistTab (M10, M12)** *(needs: 5.3, 4.6, 4.7)*
  - **What:** Implement `src/features/checklist/ChecklistTab.tsx`. Render `draft.checklist` as `Checkbox` + editable text rows. Wire `TOGGLE_CHECKLIST_ITEM`, `EDIT_CHECKLIST_ITEM`, `ADD_CHECKLIST_ITEM`, `REMOVE_CHECKLIST_ITEM`, `UNDO_REMOVE_CHECKLIST_ITEM`. Add "Add item" button. Add "Copy checklist" button.
  - **Files:** `src/features/checklist/ChecklistTab.tsx`, `src/components/Checkbox/`
  - **Verify:** Tick an item → `is_done: true`. Edit text → `item_text` updates. Remove → item disappears with undo option for 5 s. Copy produces plain text.

- [x] **5.5 — Edge case: empty and too-short input** *(needs: 3.4)*
  - **What:** Confirm `HomeScreen` already handles these (from Phase 3). Add tests for the boundary: exactly `MIN_INPUT_CHARS - 1` chars → error; exactly `MIN_INPUT_CHARS` → proceeds.
  - **Files:** `tests/ui/HomeScreen.test.tsx`
  - **Verify:** Tests pass. No result is shown for invalid input — the user stays on the Home screen.

- [x] **5.6 — Edge case: very long input (truncation notice)** *(needs: 3.8)*
  - **What:** When `result.truncatedAt` is set, show a `Notice` (warning variant) in the review panel: "Your request was longer than 8,000 characters. Only the first 8,000 were reviewed." Add a visual divider in the original panel after the reviewed portion.
  - **Files:** `src/features/review/ReviewScreen.tsx`, `src/components/Notice/`
  - **Verify:** Pass a 10,000-character string; truncation notice appears. Verified portion shows correctly in the original panel.

- [x] **5.7 — Edge case: nothing recognised** *(needs: 3.8)*
  - **What:** When `result.findings` has zero Confirmed or Unclear items, show the "no stated details" notice and still display the standard questions (from `missing.ts`).
  - **Files:** `src/features/review/ReviewScreen.tsx`, `src/components/EmptyState/`
  - **Verify:** Pass "hello" (too short fails) → too-short error. Pass a 30-character non-English phrase → "no stated details" notice + standard questions visible.

- [x] **5.8 — Timing assertion** *(needs: 2.7)*
  - **What:** Add a test in `tests/engine/guard.test.ts` that calls `review()` on the longest fixture and asserts `performance.now()` delta < 1000 ms.
  - **Files:** `tests/engine/guard.test.ts`
  - **Verify:** Test passes on CI (GitHub Actions runner is slower than local — if it fails, check at 2000 ms first).

### Phase 5 — Definition of Done

- [x] All 13 MVP features (M1–M13) have at least one test covering their core behaviour.
- [x] `classifier.test.ts` shows ≥ 90% vague-term flagging rate on the fixture set.
- [x] All four edge cases (empty, too-short, truncated, nothing recognised) show the correct UI state.
- [x] Timing test passes: `review()` completes in < 1 s on the longest fixture.
- [x] `npm test` passes with zero failures.

---

## Phase 6 — Notices, accessibility and polish (M13)

**Goal:** The product is honest, accessible to WCAG AA, and visually complete in both themes. A judge can use it without a walkthrough.

---

- [x] **6.1 — Privacy and honesty notices (M13)** *(needs: 3.3)*
  - **What:** Add privacy pill to the Navbar ("Text stays in your browser") that opens `PrivacyModal`. Implement `src/features/notices/PrivacyModal.tsx` with a full explanation. Add `FirstReviewNotice.tsx` (shown once per session, dismissed by `DISMISS_FIRST_NOTICE`): "These labels are suggestions — check each one before sending."
  - **Files:** `src/features/notices/PrivacyModal.tsx`, `src/features/notices/FirstReviewNotice.tsx`, `src/layout/Navbar.tsx`
  - **Verify:** Privacy modal opens and closes with keyboard. First-review notice shows on first result, not on subsequent ones. `dismissedFirstNotice: true` persists for the session.

- [x] **6.2 — Accessibility pass: axe and keyboard** *(needs: all Phase 3–5 UI)*
  - **What:** Run `a11y.test.tsx` with axe on screens S1–S5 in both light and dark themes. Fix every violation. Manually verify: tab order, focus rings, all interactive elements reachable by keyboard, no color-only status.
  - **Files:** `tests/ui/a11y.test.tsx`, any component files with violations
  - **Verify:** `a11y.test.tsx` passes with zero axe violations in both themes. Manual keyboard walkthrough: paste → Review → select finding → edit brief → copy questions, all without a mouse.

- [x] **6.3 — Live announce regions** *(needs: 3.5)*
  - **What:** Implement `src/hooks/useLiveAnnounce.ts` (polite `aria-live` region). Announce: "Review complete — N confirmed, N unclear, N missing" after `REVIEW_SUCCESS`. Announce "Copied" after a successful copy. Announce errors with `role="alert"`.
  - **Files:** `src/hooks/useLiveAnnounce.ts`
  - **Verify:** Screen reader (or axe live region check) announces results without moving focus.

- [x] **6.4 — Responsive layout** *(needs: 3.3)*
  - **What:** Verify the two-panel layout on mobile. Below 640 px, stack the original panel above the tabs (collapsible). Implement `src/hooks/useMediaQuery.ts` using breakpoints from `DESIGN.md §4.4`. Table component reflows below 640 px.
  - **Files:** `src/hooks/useMediaQuery.ts`, `src/components/Table/`, layout CSS modules
  - **Verify:** Chrome DevTools at 375 px: everything readable, all tabs reachable, copy works.

- [x] **6.5 — Dark mode verification** *(needs: 1.6, all UI)*
  - **What:** Walk through every screen in dark mode. Check all text/background pairs against the tokens in `DESIGN.md §2.3`. Fix any contrast failures.
  - **Files:** Any component CSS modules with failures
  - **Verify:** `a11y.test.tsx` passes in dark theme. Lighthouse contrast check passes.

- [x] **6.6 — `EmptyState`, `Skeleton` and loading polish** *(needs: 3.8)*
  - **What:** Implement `src/components/Skeleton/` with correct dimensions matching final content (prevents layout shift). Confirm Skeletons appear during `status: 'loading'`. Implement `src/components/EmptyState/` for zero-results state.
  - **Files:** `src/components/Skeleton/`, `src/components/EmptyState/`
  - **Verify:** Press Review; skeletons appear immediately, then are replaced by content. No layout shift (visible in DevTools Performance panel).

### Phase 6 — Definition of Done

- [x] `a11y.test.tsx` passes with zero axe violations in both light and dark themes.
- [x] Privacy modal and first-review notice are both present and keyboard-operable.
- [ ] Layout is usable at 375 px on a phone.
- [ ] Skeletons appear during loading; no layout shift.
- [x] All copy actions have toast feedback and a keyboard-accessible fallback.

---

## Phase 7 — Fixture expansion and measurement

**Goal:** The engine meets the PRD's quantitative targets. The team has numbers to show the judges.

---

- [x] **7.1 — Expand fixture set to 20+** *(needs: Phase 5)*
  - **What:** Each team member writes at least 5 more fixture files and their expected outputs. Cover: website, app, design, copywriting requests; requests with contradiction candidates; requests with non-English fragments; very detailed requests; requests with conflicting scope signals.
  - **Files:** `tests/fixtures/requests/*.txt`, `tests/fixtures/expected/*.json`
  - **Verify:** `tests/fixtures/requests/` contains 20 or more files. Each has a matching expected file.

- [x] **7.2 — Grow rule patterns from fixture failures** *(needs: 7.1)*
  - **What:** Run `classifier.test.ts` on the full 20+ fixture set. For each false negative or false positive, add or adjust a pattern in `engine/rules/patterns.ts`, `vagueTerms.ts` or `hedgeWords.ts`. Re-run until ≥ 95% Confirmed precision and ≥ 90% vague-term recall.
  - **Files:** `src/engine/rules/patterns.ts`, `src/engine/rules/vagueTerms.ts`, `src/engine/rules/hedgeWords.ts`
  - **Verify:** `classifier.test.ts` reports ≥ 95% precision and ≥ 90% vague-term recall on the full fixture set.

- [x] **7.3 — Record and document the numbers** *(needs: 7.2)*
  - **What:** Capture the CI output of `classifier.test.ts` and `guard.test.ts`. Add a "Measured quality" table to `README.md` with actual numbers against PRD targets.
  - **Files:** `README.md`
  - **Verify:** `README.md` shows: quote-match rate (target 100%), Confirmed precision (target ≥ 95%), vague-term recall (target ≥ 90%), hedged-left-as-Confirmed rate (target < 5%), median `review()` time (target < 1 s).

- [ ] **7.4 — Final deployment check** *(needs: 7.3)*
  - **What:** Push to `main`. Wait for CI to go green and auto-deploy. Open the live URL in a private browser window on a fresh network. Complete Flow A and Flow B without any walkthrough. Test offline (DevTools → Network → Offline) — the product must still work after first load.
  - **Files:** None (operational check)
  - **Verify:** Flow A completes in a private window. Flow B produces a copyable question list. Offline mode works. All three members have commits visible in the repository.

### Phase 7 — Definition of Done

- [x] 20+ fixture files, each with an expected output file.
- [x] `classifier.test.ts` ≥ 95% Confirmed precision and ≥ 90% vague-term recall on the full set.
- [x] `guard.test.ts` 100% quote match on all fixtures.
- [x] `README.md` has a measured quality table with actual numbers.
- [ ] Live URL passes the full end-to-end check in a private window.
- [ ] All three team members have commits in the repository.

---

## Dependency map

```
Phase 1 (Scaffold)
  └── Phase 2 (Engine)
        ├── Phase 3 (Home + Findings UI) ──────────────┐
        │     └── Phase 4 (Brief + Questions + Copy)   │
        │           └── Phase 5 (Checklist + Edge cases)
        │                 └── Phase 6 (A11y + Polish)
        │                       └── Phase 7 (Fixtures + Measure)
        └── Phase 4 (brief.ts, questions.ts, format.ts)
```

Tasks within each phase are mostly sequential. The key cross-phase dependency is that **Phase 2 must be complete before Phase 3 or 4 can produce real output** — but Phase 1 and the early Phase 3 UI skeleton (layout, components) can start in parallel with Phase 2 engine work.

---

## Cut line

If the deadline forces cuts, drop in this order per `PRD.md §4`:

| Cut order | What to drop | Impact |
|---|---|---|
| 1st | Phase 6 polish (6.4–6.6) | Responsive layout and skeleton animations are absent; core still works |
| 2nd | Phase 5.6 truncation notice | Long inputs are silently truncated; a minor honesty gap |
| 3rd | Phase 7 fixture expansion | Fewer measured numbers for judges; engine still works |
| 4th | M8 reverse selection (mark → finding) | Click-to-highlight works one way only |
| **Never** | M3, M4, M5, M9, M11, M12 | Without these the core workflow does not exist |

# BriefReady: FEATURES.md — Feature Build Guide

| | |
|---|---|
| **Product** | BriefReady |
| **Team** | Thehood (Suhrid Sinha, Abhay Singh, Tushar Sinha) |
| **Sources** | `PRD.md`, `DESIGN.md`, `ARCHITECTURE.md`, `PLAN.md` |
| **Scope** | MVP only — M1 through M13 |

> **Database and API:** The MVP has no database and no API. All state is in-memory, lost on
> refresh by design. `DATABASE.md` and `API.md` cover a post-MVP phase and are not referenced
> here. Every feature below reads from and writes to the in-memory reducer in `src/state/`.

> **Workflow rule (from the prompt):** Build one feature at a time. After completing a feature,
> update the corresponding PLAN.md checkboxes and confirm before starting the next feature.

---

## Contents

- [F1 — Paste input (M1)](#f1--paste-input-m1)
- [F2 — Original request view (M2)](#f2--original-request-view-m2)
- [F3 — Classifier (M3)](#f3--classifier-m3)
- [F4 — Quoted evidence (M4)](#f4--quoted-evidence-m4)
- [F5 — Evidence guard (M5)](#f5--evidence-guard-m5)
- [F6 — Vague-term and hedge flagging (M6)](#f6--vague-term-and-hedge-flagging-m6)
- [F7 — Missing-decision detection (M7)](#f7--missing-decision-detection-m7)
- [F8 — Click-to-highlight (M8)](#f8--click-to-highlight-m8)
- [F9 — Draft brief (M9)](#f9--draft-brief-m9)
- [F10 — Deliverables checklist (M10)](#f10--deliverables-checklist-m10)
- [F11 — Client questions (M11)](#f11--client-questions-m11)
- [F12 — Edit and copy (M12)](#f12--edit-and-copy-m12)
- [F13 — Privacy and honesty notices (M13)](#f13--privacy-and-honesty-notices-m13)

---

## F1 — Paste input (M1)

### What it does
Provides the product's single entry point: one textarea for the client's request, a Review
button, and a "Try an example" option. This is everything a user needs to start. Without it,
no other feature is reachable.

### User stories covered
- *As a freelancer, I want to paste a client's message into one box, so that I can review it
  without retyping anything.*
- *As a first-time visitor, I want to load an example request, so that I can see what the
  product does before using my own text.*

### Screen and components (DESIGN.md S1)
| Element | Component | Notes |
|---|---|---|
| Page shell | `PageShell`, `Navbar`, `Footer` | Full layout with skip link |
| Textarea | `TextArea` | Source Serif 4 font; character counter; `aria-describedby` for helper and error |
| Character counter | inside `TextArea` | Warning at 90% of `MAX_INPUT_CHARS`, error at 100% |
| Review button | `Button` (Primary, Large) | Always enabled; validation runs on press, not on change |
| Try an example | `Button` (Secondary) | Fills textarea; does not auto-submit |
| Info notice | `Notice` (info variant) | "Labels are suggestions for you to check." |
| Inline error | inside `TextArea` | Appears below the field on empty or too-short submit |

### Database tables
None — MVP only.

### API endpoints
None — MVP only.

### State shape
```ts
// AppState fields involved
input: string              // SET_INPUT(text)
inputError: "empty" | "tooShort" | null   // INPUT_ERROR
screen: "home" | "review"  // changes on REVIEW_START
status: "idle" | "loading" | "ready" | "error"
```

### Actions dispatched
| Action | When |
|---|---|
| `SET_INPUT(text)` | On every textarea change |
| `INPUT_ERROR("empty")` | Review pressed with zero characters |
| `INPUT_ERROR("tooShort")` | Review pressed with 1–`MIN_INPUT_CHARS` characters |
| `LOAD_EXAMPLE` | "Try an example" pressed |
| `REVIEW_START` | Review pressed with valid input |

### Build order
1. Add `src/features/home/exampleRequests.ts` with 2 sample requests (vague website and app briefs).
2. Build `TextArea` component: label, textarea, helper text, counter, error state. All linked by `id`/`aria-describedby`.
3. Build `HomeScreen.tsx`: lay out the hero, wire `SET_INPUT` on every keystroke, wire `LOAD_EXAMPLE`, wire `REVIEW_START` with inline validation.
4. Wire `App.tsx` screen switch so `status: "loading"` renders `ReviewScreen` skeleton.
5. Add `useFocusOnMount` on `HomeScreen`'s `h1` so returning from the review screen restores focus correctly.

### Edge cases and validation rules
| Case | Behaviour |
|---|---|
| Empty submit | Error below textarea: "Please paste a client request." `inputError: "empty"` |
| Too short (< `MIN_INPUT_CHARS`) | Error: "Request is too short. Paste the full message." `inputError: "tooShort"` |
| At `MAX_INPUT_CHARS` exactly | Counter turns error red; Review still works; engine truncates silently |
| Over `MAX_INPUT_CHARS` | Counter stays at max; textarea blocks further input or truncates on paste |
| Example loaded | Info toast: "Example loaded. Press Review request." Textarea value replaced, counter updates, any existing error clears |
| "Try an example" while text is present | Replaces without warning (no edits saved — this is the Home screen, not the Review screen) |

### Loading state
On `REVIEW_START` the Review button shows its Loading state: spinner + "Reviewing…", `aria-busy="true"`, clicks ignored. Navigation to `ReviewScreen` happens as soon as the reducer processes the action; the right panel shows skeletons while the engine runs.

### Acceptance criteria
- [ ] Textarea accepts pasted text and updates `state.input` on each change.
- [ ] Submitting empty input shows the inline error and keeps the user on S1.
- [ ] Submitting fewer than `MIN_INPUT_CHARS` characters shows the too-short error.
- [ ] "Try an example" fills the textarea with a sample request and shows a toast.
- [ ] "Try an example" does not submit the form automatically.
- [ ] Review button shows "Reviewing…" state while analysis runs.
- [ ] Character counter warns at 90% and turns error at 100%.
- [ ] Tab order: textarea → Review → Try an example. All reachable by keyboard.
- [ ] `HomeScreen.test.tsx` passes for all error and example-load cases.

### PLAN.md tasks to tick on completion
- [ ] 1.6, 1.7 (tokens, config, Lucide), 3.1 (state), 3.2 (Button, Badge, Card), 3.3 (layout), 3.4 (TextArea + HomeScreen), 3.5 (App.tsx screen switch)

---

## F2 — Original request view (M2)

### What it does
Keeps the pasted text visible, unchanged, beside all results. Every quote in every finding
points back to a phrase in this panel. Without it, users cannot verify that findings are real.

### User story covered
- *As a freelancer, I want to see the original message beside the results, so that I can check
  findings against what the client really wrote.*

### Screen and components (DESIGN.md S2, left panel)
| Element | Component | Notes |
|---|---|---|
| Left panel | `OriginalRequestPanel` | Sticky under navbar; independent scroll |
| Panel header | inline in panel | "Original request" (`--text-h4`), highlight legend |
| Request text | text nodes + `<mark>` elements | Source Serif 4; read-only; never `dangerouslySetInnerHTML` |
| Highlight legend | small inline list | `__` Confirmed (success), `..` Unclear (warning) |

### Database tables
None — MVP only.

### API endpoints
None — MVP only.

### State shape
```ts
// AppState fields involved
result: ReviewResult | null    // contains original text and finding spans
selectedFindingId: string | null
```

### Build order
1. Build `OriginalRequestPanel.tsx`: accept `text` and `spans` props. Split text at span offsets into interleaved text nodes and `<mark>` elements.
2. Apply `data-finding-id` attribute to each `<mark>` so selection logic can identify it.
3. Apply a `selected` CSS class when `mark.findingId === state.selectedFindingId`.
4. Add scroll-into-view when the selected mark changes.
5. Memoize with `React.memo` — this component only re-renders when `spans` or `selectedFindingId` changes.

### Edge cases and validation rules
| Case | Behaviour |
|---|---|
| No findings yet | Panel still renders with the plain request text, no marks |
| Finding spans overlap | Should not happen (guard prevents it); if it does, render the text as plain — never crash |
| Multi-byte characters (emoji) | Offsets use `Array.from` counts, not `charCodeAt`, matching the engine's output |
| Very long request (truncated) | Dashed divider rendered at `truncatedAt` offset, labelled "Not reviewed" |
| Tablet (768–1023px) | Panel stacks above tabs; collapsed to 8 lines with "Show full request" ghost button |
| Mobile (< 768px) | Collapsible card at top; selecting a finding opens a bottom sheet |

### Acceptance criteria
- [ ] Original text is displayed exactly as pasted — no normalisation visible to the user.
- [ ] `<mark>` elements are rendered using text node splitting, never `dangerouslySetInnerHTML`.
- [ ] Marks for Confirmed findings use `--color-success-subtle`; Unclear use `--color-warning-subtle`.
- [ ] No mark is rendered for Missing findings (they have no quote).
- [ ] Panel is sticky under the navbar on desktop and scrolls independently of the right panel.
- [ ] Truncation divider appears when `result.truncatedAt` is set.
- [ ] `ReviewFlow.test.tsx` confirms marks render for the correct spans.

### PLAN.md tasks to tick on completion
- [ ] 3.7 (OriginalRequestPanel), 3.8 (ReviewScreen shell)

---

## F3 — Classifier (M3)

### What it does
The core of the product. Runs a pure TypeScript analysis pipeline on the pasted text and
produces a list of findings labelled Confirmed, Unclear or Missing. No network call, no AI —
deterministic rule-based extraction with start/end offsets for every quote.

### User story covered
- *As a freelancer, I want each point labelled Confirmed, Unclear or Missing, so that I know at
  a glance what I can rely on.*

### Screen and components (DESIGN.md S2, right panel)
| Element | Component | Notes |
|---|---|---|
| Summary card | `SummaryCard` | Counts per label; "All N quotes verified" badge |
| Findings tab | `FindingsTab` | Three groups: Confirmed, Unclear, Missing |
| Finding card | `FindingCard` | Label badge, category tag, quote block |
| Missing table | `MissingTable` | 11 standard decisions; shown at the bottom of Findings tab |

### Database tables
None — MVP only. The 11 decision types live in `src/engine/rules/decisions.ts`.

### API endpoints
None — MVP only.

### Engine pipeline (pure TypeScript, `src/engine/`)
```
prepare(text)
  → extract(preparedText)      // regex patterns per category
  → classify(candidates)       // Confirmed or Unclear per hit
  → hedges(classified)         // M6: downgrade hedged / flag vague
  → missing(classified)        // M7: add Missing for unsettled decisions
  → guard(findings, original)  // M5: drop unmatched quotes
  → derive(findings)           // M9, M10, M11: brief, checklist, questions
→ ReviewResult
```

### Build order
1. `src/engine/types.ts` — all type definitions.
2. `src/engine/prepare.ts` — cap, normalise, return `{ text, truncatedAt }`.
3. `src/engine/rules/patterns.ts` — 3–5 regex patterns per category for the first batch.
4. `src/engine/rules/decisions.ts` — all 11 decision type definitions.
5. `src/engine/extract.ts` — run patterns, record offsets using `Array.from` for multi-byte safety.
6. `src/engine/classify.ts` — assign Confirmed or Unclear per candidate.
7. `src/engine/index.ts` — wire the pipeline, return `{ ok: true, result }` or `{ ok: false, error }`.
8. `FindingCard`, `SummaryCard`, `FindingsTab`, `MissingTable` components.
9. Wire `REVIEW_SUCCESS` / `REVIEW_FAILURE` in the reducer.

### Edge cases and validation rules
| Case | Behaviour |
|---|---|
| Nothing recognised | `findings` is empty except Missing items; show "no stated details" notice |
| Engine throws | Caught in `review()`; returns `{ ok: false, error }`; UI shows error banner with "Try again" |
| Duplicate hits (same phrase, two patterns) | `extract.ts` deduplicates by `start` offset |
| Category not in the defined set | Drops the candidate; never shows an unknown category |
| Empty result after guard | Same as "nothing recognised" |

### Loading state
Right panel shows `Skeleton` cards (matching the height of real finding cards) until `REVIEW_SUCCESS` fires. Left panel shows the plain text immediately with no marks.

### Error state
Error banner (`Notice` error variant): "We could not review this text. Your text is unchanged. Try again." Secondary "Try again" button dispatches `NEW_REQUEST` and returns to S1 with the input preserved.

### Acceptance criteria
- [ ] `review(text)` returns `{ ok: true, result }` for all five initial fixture inputs.
- [ ] Result contains at least one finding for any request longer than `MIN_INPUT_CHARS`.
- [ ] Each finding has `label`, `category`, `quote`, `start`, `end`.
- [ ] Findings are grouped Confirmed → Unclear → Missing in the UI.
- [ ] Summary card counts match the actual finding arrays.
- [ ] Engine imports nothing from `components/`, `features/`, `state/`, or `hooks/`.
- [ ] `classifier.test.ts` ≥ 95% Confirmed precision on the five initial fixtures.
- [ ] `guard.test.ts` passes — 100% of quotes are exact substrings of the original.
- [ ] Loading skeletons appear; error banner appears and "Try again" works.

### PLAN.md tasks to tick on completion
- [ ] 2.1, 2.2, 2.3, 2.4, 2.5, 2.7, 2.8, 3.6, 3.8

---

## F4 — Quoted evidence (M4)

### What it does
Every Confirmed and Unclear finding displays the exact phrase the client wrote. This is the
user's proof for each label. No finding may show a generated or paraphrased quote — only
verbatim text from the original request.

### User story covered
- *As a freelancer, I want the client's exact phrase shown for every Confirmed and Unclear
  point, so that I can trust or challenge it.*

### Screen and components (DESIGN.md S2)
| Element | Component | Notes |
|---|---|---|
| Quote block | inside `FindingCard` | Source Serif 4, `--color-text-muted`, left border `--color-border-strong` |
| Quote text | plain text node | Never `dangerouslySetInnerHTML`; value is `finding.quote` |

### Database tables
None — MVP only.

### API endpoints
None — MVP only.

### State shape
```ts
// Finding fields involved
quote: string         // the exact client phrase
quote_start: number   // character offset in the original
quote_end: number     // character offset in the original
label: "confirmed" | "unclear"  // Missing findings have no quote
```

### Build order
Quote display is part of `FindingCard` (built in F3). The specific work here is:
1. Render the `quote` field in Source Serif 4 inside a visually distinct block.
2. Confirm Missing findings render no quote block at all — the component checks `finding.label !== "missing"` before rendering it.
3. Confirm the quote text is a plain text node, not HTML.

### Edge cases and validation rules
| Case | Behaviour |
|---|---|
| Missing finding | No quote block rendered. Card shows the decision name and "Not mentioned" |
| Quote contains `<` or `>` | React renders as text — no XSS risk since we never use `dangerouslySetInnerHTML` |
| Quote is longer than the card width | Wraps normally; no truncation (the user needs to see the whole phrase) |

### Acceptance criteria
- [ ] Every Confirmed and Unclear finding card shows a quote block.
- [ ] Quote block text matches `finding.quote` exactly, character for character.
- [ ] No Missing finding renders a quote block.
- [ ] Quote block uses Source Serif 4 and is visually distinct from the finding label.
- [ ] `ReviewFlow.test.tsx` asserts `finding.quote` appears in the rendered card.

### PLAN.md tasks to tick on completion
- [ ] Part of 3.6 (FindingCard) — tick when quote block rendering is confirmed in tests.

---

## F5 — Evidence guard (M5)

### What it does
Before any finding is shown to the user, the guard checks that
`original.slice(start, end) === finding.quote` exactly. Any finding that fails is silently
dropped and counted. The Summary card shows "All N quotes verified against your text" (or
"N findings removed" if any were dropped). This turns "no silent assumptions" into an
enforced rule.

### User story covered
- *As a cautious user, I want the product to drop any finding it cannot support with an exact
  quote, so that I am never shown something the client did not say.*

### Screen and components (DESIGN.md S2, Summary card)
| Element | Component | Notes |
|---|---|---|
| Verified badge | `Badge` (Verified variant) | Shield icon + "All N quotes verified" |
| Dropped-count notice | `Notice` (warning variant) | Only shown if `droppedCount > 0` |

### Database tables
None — MVP only. The equivalent DB trigger (`findings_evidence_guard`) is documented in `DATABASE.md §008_triggers.sql` for the post-MVP phase only.

### API endpoints
None — MVP only.

### Engine function (`src/engine/guard.ts`)
```ts
function guard(findings: ClassifiedFinding[], original: string): GuardResult {
  // For each finding where label !== "missing":
  //   assert original.slice(start, end) === quote exactly
  //   drop failures, increment droppedCount
  // Return { passed: Finding[], droppedCount: number }
}
```

### Build order
1. Implement `guard.ts` as described above.
2. Wire it between `classify`/`hedges` and `derive` in `engine/index.ts`.
3. Include `droppedCount` in `ReviewResult`.
4. In `SummaryCard`, show the shield badge when `droppedCount === 0`; show the warning notice when `droppedCount > 0`: "N findings were removed because their quote could not be verified."
5. Write `guard.test.ts`: a finding with a correctly matching quote passes; one with a deliberately wrong `end` offset is dropped; `droppedCount` increments correctly.

### Edge cases
| Case | Behaviour |
|---|---|
| All findings pass | Shield badge: "All N quotes verified against your text" |
| Some findings dropped | Warning notice with count; remaining findings still shown |
| All findings dropped | Zero Confirmed/Unclear findings; treated as "nothing recognised" (F3 edge case) |
| Missing findings | Skipped by the guard — they have no quote to verify |

### Acceptance criteria
- [ ] `guard.ts` drops any finding where `original.slice(start, end) !== quote`.
- [ ] `droppedCount` in `ReviewResult` equals the number of dropped findings.
- [ ] "All N quotes verified" badge appears when `droppedCount === 0`.
- [ ] Warning notice appears when `droppedCount > 0`, showing the exact count.
- [ ] `guard.test.ts` passes: correct offsets pass; wrong offsets are dropped.
- [ ] No test fixture produces a dropped finding (all patterns must produce correct offsets).

### PLAN.md tasks to tick on completion
- [ ] 2.6 (guard.ts and guard.test.ts)

---

## F6 — Vague-term and hedge flagging (M6)

### What it does
Words like "modern", "ASAP", "quickly" are flagged Unclear with a "Vague term" tag. Details
wrapped in hedges ("about 5 pages", "maybe a logo") are downgraded from Confirmed to Unclear
with a "Hedged" tag. No Confirmed finding may carry a non-null `flag`. This prevents false
confidence.

### User story covered
- *As a freelancer, I want vague words such as "modern" or "ASAP" flagged, so that I do not
  mistake them for real requirements.*

### Screen and components (DESIGN.md S2, FindingCard)
| Element | Component | Notes |
|---|---|---|
| Vague-term finding | `FindingCard` (Unclear label) | "Vague term" category tag; quote is the vague word |
| Hedged finding | `FindingCard` (Unclear label) | "Hedged" category tag; quote is the original phrase |
| Flag indicator | `Badge` inside `FindingCard` | Small warning badge: "Vague term" or "Hedged" |

### Database tables
None — MVP only. The equivalent DB constraint (`findings_flag_never_confirmed`) is in `DATABASE.md §005_findings.sql`.

### API endpoints
None — MVP only.

### Engine function (`src/engine/hedges.ts`)
```ts
// Step 1: for each candidate from classify.ts
//   scan vagueTerms.ts — if the quote IS a vague term → flag: "vague_term", label: "unclear"
//   scan hedgeWords.ts — if a hedge word is within N tokens of the quote → flag: "hedged", downgrade to "unclear"
// Step 2: enforce the invariant: no Confirmed finding may have a non-null flag
```

Rule data lives in `src/engine/rules/vagueTerms.ts` and `src/engine/rules/hedgeWords.ts`.

### Build order
1. Populate `vagueTerms.ts`: modern, simple, clean, nice, good, ASAP, quickly, soon, fast, standard, basic, professional, fresh, responsive, easy, minimal.
2. Populate `hedgeWords.ts`: maybe, perhaps, possibly, probably, about, around, roughly, approximately, something like, kind of, sort of, ideally, if possible.
3. Implement `hedges.ts`: scan both lists against each candidate's quote and surrounding tokens.
4. Wire between `classify` and `guard` in `engine/index.ts`.
5. Update `FindingCard` to display the `flag` badge when present.
6. Update `classifier.test.ts` with hedge and vague-term cases from the fixture set.

### Edge cases and validation rules
| Case | Behaviour |
|---|---|
| Vague term inside a longer confirmed phrase ("a modern website with 5 pages") | The scope_quantity finding ("5 pages") stays Confirmed; a separate vague_term finding is generated for "modern" |
| Hedge near a Missing finding | Missing findings have no quote; hedge scanning does not apply |
| Confirmed finding with a flag | Must never happen — `hedges.ts` enforces this; `classifier.test.ts` asserts it |
| Vague term not in `vagueTerms.ts` | Falls through; not flagged (safe — unknown words do not cause false negatives on a Confirmed) |

### Acceptance criteria
- [ ] Every word in `vagueTerms.ts` is flagged Unclear when it appears as the full quote of a finding.
- [ ] A phrase like "about 5 pages" produces a finding with `flag: "hedged"` and `label: "unclear"`.
- [ ] No Confirmed finding has a non-null `flag`. `classifier.test.ts` asserts this.
- [ ] `FindingCard` renders the "Vague term" or "Hedged" badge when `flag` is set.
- [ ] `classifier.test.ts` ≥ 90% vague-term recall on the full fixture set.
- [ ] `classifier.test.ts` < 5% hedged findings left as Confirmed.

### PLAN.md tasks to tick on completion
- [ ] 5.1, 5.2

---

## F7 — Missing-decision detection (M7)

### What it does
Checks the pasted request against 11 standard project decisions. Any decision the client did
not address becomes a Missing finding, which then drives a question (F11) and an empty brief
field (F9). This finds what the client did not say — the other half of the classifier's job.

### User story covered
- *As a freelancer, I want decisions the client never mentioned listed, so that I notice what is
  missing before I quote.*
- *As a student, I want to see which standard questions apply to a typical request, so that I
  learn what a complete brief needs.*

### Screen and components (DESIGN.md S2, MissingTable)
| Element | Component | Notes |
|---|---|---|
| Missing decisions table | `MissingTable` | 11 rows; check icon if addressed, question icon if not |
| Missing finding cards | `FindingCard` (Missing label) | No quote block; decision name as the label |

### Database tables
None — MVP only. The 11 decision types mirror `DATABASE.md §011_reference_data.sql` exactly, but live in `src/engine/rules/decisions.ts`.

### API endpoints
None — MVP only.

### The 11 standard decisions (`src/engine/rules/decisions.ts`)
```
deliverable, size, features, deadline, budget,
content_owner, design_direction, technology,
hosting, revisions, definition_of_done
```

### Engine function (`src/engine/missing.ts`)
```ts
// For each of the 11 decisions:
//   if no surviving finding has this decision_type_id → create a Missing finding
//   Missing findings: label: "missing", decision_type_id set, NO quote fields
```

### Build order
1. Populate `decisions.ts` with all 11 entries, each with `code`, `name`, and `why_it_matters` text.
2. Implement `missing.ts` as described.
3. Wire after `guard` in `engine/index.ts` (guard only drops Confirmed/Unclear; Missing are generated fresh here).
4. Build `MissingTable` component: a 2-column table (Decision / Status); check icon for addressed, question mark icon for missing; reflows to a stacked card list below 640px.
5. Write `missing.test.ts`: a request mentioning only deliverable and deadline produces 9 Missing findings.

### Edge cases and validation rules
| Case | Behaviour |
|---|---|
| Very detailed request (all 11 addressed) | Zero Missing findings; table shows all checks; MissingTable still renders with a "Nothing missing" state |
| A decision addressed as Unclear | Still counts as addressed — the user knows about it, they just need clarification |
| A decision addressed but then dropped by the guard | The guard drop means no surviving finding; missing.ts generates a Missing item |
| Nothing recognisable | All 11 are Missing; Info notice: "We found no stated details to confirm." |

### Acceptance criteria
- [ ] Any of the 11 decisions not covered by a surviving finding produces a Missing finding.
- [ ] A finding with `label: "missing"` has `decision_type_id` set and `quote`, `start`, `end` all null.
- [ ] `MissingTable` shows all 11 rows with correct check/question icons.
- [ ] `MissingTable` reflows below 640px.
- [ ] `missing.test.ts` passes: 9 Missing findings for a request covering only 2 decisions.

### PLAN.md tasks to tick on completion
- [ ] 4.1 (missing.ts), part of 3.8 (MissingTable)

---

## F8 — Click-to-highlight (M8)

### What it does
Clicking a finding card highlights its quote in the original request panel. Clicking a
highlighted phrase selects its finding card. Escape clears both. This makes quote verification
a one-click action.

### User story covered
- *As a freelancer, I want to click a finding and see its phrase highlighted in the original
  text, so that I can verify it in one step.*

### Screen and components (DESIGN.md S2, both panels)
| Element | Component | Notes |
|---|---|---|
| Finding card | `FindingCard` | `onClick` → `SELECT_FINDING(id)` |
| Mark element | `<mark>` inside `OriginalRequestPanel` | `onClick` → `SELECT_FINDING(id)` |
| Selection hook | `useSelection.ts` | Wraps dispatch; handles Escape |
| Selected finding | CSS class `selected` on card | `--color-primary-subtle` background |
| Selected mark | CSS class `selected` on `<mark>` | Stronger highlight + scroll into view |

### Database tables
None — MVP only.

### API endpoints
None — MVP only.

### State shape
```ts
selectedFindingId: string | null
// SET by: SELECT_FINDING(id)
// CLEARED by: CLEAR_SELECTION, NEW_REQUEST, REVIEW_START
```

### Build order
1. Implement `useSelection.ts`: wraps `useAppDispatch`; exports `select(id)` and `clear()`; adds a `keydown` listener for `Escape` → `CLEAR_SELECTION`.
2. In `FindingCard`: add `onClick={() => select(finding.id)}` and `aria-pressed={selected}`.
3. In `OriginalRequestPanel`: add `onClick` on each `<mark>` dispatching `SELECT_FINDING(findingId)`.
4. Add `scrollIntoView({ block: 'nearest' })` when `selectedFindingId` changes in both the card and the mark.
5. Apply `selected` CSS class driven by `state.selectedFindingId === finding.id`.

### Edge cases and validation rules
| Case | Behaviour |
|---|---|
| Missing finding clicked | No mark in the original panel; nothing highlights — card still shows selected style |
| Same finding clicked twice | `SELECT_FINDING` is idempotent; selection stays |
| Escape pressed | `CLEAR_SELECTION` → both card and mark deselect |
| Navigating to a different tab | `selectedFindingId` stays in state; mark stays highlighted; on return to Findings the card is still selected |
| Screen reader | `FindingCard` has `role="button"` or is a `<button>`; `aria-pressed` reflects selection state |

### Acceptance criteria
- [ ] Clicking a FindingCard sets `state.selectedFindingId` and scrolls the matching mark into view.
- [ ] Clicking a `<mark>` sets `state.selectedFindingId` and scrolls the matching card into view.
- [ ] Pressing Escape clears `selectedFindingId` and removes the selected style from both.
- [ ] Missing findings can be selected (card highlight) but nothing highlights in the panel.
- [ ] The whole flow is reachable by keyboard (Tab to card, Enter to select, Escape to clear).
- [ ] `ReviewFlow.test.tsx` covers both selection directions and Escape.
- [ ] No `dangerouslySetInnerHTML` anywhere (ESLint ban confirms this).

### PLAN.md tasks to tick on completion
- [ ] 3.7 (useSelection, OriginalRequestPanel mark interaction), 3.8 (FindingCard onClick)

---

## F9 — Draft brief (M9)

### What it does
Builds a draft brief from Confirmed findings only. Every decision type gets a field. If a
Confirmed finding covers it, the field shows the client's exact quote. Otherwise the field
reads "To be confirmed." Every field is editable. Nothing in the brief is a guess.

### User stories covered
- *As a freelancer, I want a draft brief built only from confirmed details, so that nothing in
  it is a guess.*
- *As a freelancer, I want unresolved fields to read "To be confirmed", so that gaps are
  visible and cannot be missed.*

### Screen and components (DESIGN.md S3)
| Element | Component | Notes |
|---|---|---|
| Brief tab | `BriefTab` | Inside the tab bar on S2 |
| Brief field card | `BriefFieldCard` | Label, Confirmed badge or dashed "To be confirmed" style, Locate ghost link |
| Editable field | `EditableField` | Click to edit; saves on blur or Enter |
| Copy brief button | `Button` (Secondary) | Top right of tab; copies all fields as plain text |
| Intro line | plain text | "Built only from what the client confirmed." |

### Database tables
None — MVP only.

### API endpoints
None — MVP only.

### Engine function (`src/engine/brief.ts`)
```ts
// For each of the 11 decision types (in PRD M7 order):
//   find the first Confirmed finding with this decision_type_id
//   BriefField { decision_type_id, field_label, value: finding.quote | null, source_finding_id }
// value === null means "To be confirmed"
// Assert: every non-null value has a source_finding_id pointing to a Confirmed finding
```

### State shape
```ts
draft: {
  briefFields: BriefField[]  // derived from result on REVIEW_SUCCESS; editable
} | null
// EDIT_BRIEF_FIELD(id, value) → updates draft.briefFields, sets hasEdits: true
```

### Build order
1. Implement `brief.ts`.
2. Wire into `engine/index.ts` (after `missing`).
3. Build `EditableField` component: shows value or dashed "To be confirmed" placeholder; becomes a `<textarea>` on click; saves on blur/Enter.
4. Build `BriefFieldCard`: wraps `EditableField`; shows Confirmed badge and "Locate" ghost link when `source_finding_id` is set.
5. Build `BriefTab`: render all 11 fields in decision-type order; wire `EDIT_BRIEF_FIELD`.
6. Add `useCopy` hook; wire "Copy brief" button.
7. Write `brief.test.ts`: assert no non-null value exists without a Confirmed source finding.

### Edge cases and validation rules
| Case | Behaviour |
|---|---|
| Field with no Confirmed source | `value: null`; renders as "To be confirmed" (dashed outline, warning tint) |
| User clears a field (deletes all text) | Resets to `value: null` → shows "To be confirmed" |
| User edits a generated value | `is_user_edited: true` on the field; `hasEdits: true` on the draft |
| "Locate" clicked on a Confirmed field | Dispatches `SELECT_FINDING(source_finding_id)`; switches to Findings tab; mark highlights |
| Re-run after editing | `ReplaceEditsModal` appears (F12); on confirm, brief is regenerated from scratch |

### Acceptance criteria
- [ ] All 11 decision-type fields render in the Brief tab.
- [ ] Confirmed fields show the client's exact quote from the finding.
- [ ] Unconfirmed fields render the "To be confirmed" placeholder with dashed outline.
- [ ] Clicking any field activates inline editing.
- [ ] Editing a field updates `draft.briefFields` and sets `hasEdits: true`.
- [ ] "Locate" link on a Confirmed field selects the matching finding and shows the highlight.
- [ ] "Copy brief" copies every field as `Label: value` plain text.
- [ ] `brief.test.ts` asserts no non-null value is without a Confirmed source.

### PLAN.md tasks to tick on completion
- [ ] 4.2 (brief.ts), 4.5 (wire into engine), 4.6 (EditableField), 4.7 (Tabs), 4.8 (BriefTab, useCopy)

---

## F10 — Deliverables checklist (M10)

### What it does
Derives a checklist of deliverables, scope items and features from Confirmed findings. Adds
"To be confirmed" items for unresolved deliverable/feature/scope decisions. Items can be
ticked as done, edited, added manually, and removed (with an undo option).

### User story covered
- *As a freelancer, I want a deliverables checklist, so that I can track what I have agreed
  to build.*

### Screen and components (DESIGN.md S4)
| Element | Component | Notes |
|---|---|---|
| Checklist tab | `ChecklistTab` | Inside tab bar on S2 |
| Checklist row | `Checkbox` + inline text + edit/remove icons | 48px min height |
| "Add item" button | `Button` (Ghost) | Adds an empty editable row; moves focus into it |
| Undo remove toast | `Toast` (Info) with Undo action | 8 seconds; no confirmation modal |
| Copy checklist button | `Button` (Secondary) | Copies `[ ]` / `[x]` per line |
| Open items counter | inline text, `aria-live` | "3 of 5 open" |

### Database tables
None — MVP only.

### API endpoints
None — MVP only.

### Engine function (`src/engine/checklist.ts`)
```ts
// From Confirmed findings with category deliverable | feature | scope_quantity:
//   ChecklistItem { item_text: finding.quote, status: "confirmed", source_finding_id }
// For decisions deliverable | features | size with no Confirmed finding:
//   ChecklistItem { item_text: decision.name, status: "to_be_confirmed", source_finding_id: null }
```

### State shape
```ts
draft: {
  checklist: ChecklistItem[]
} | null
// Actions:
// TOGGLE_CHECKLIST_ITEM(id) → is_done toggle
// EDIT_CHECKLIST_ITEM(id, text) → item_text update
// ADD_CHECKLIST_ITEM → new user_added item, focus into it
// REMOVE_CHECKLIST_ITEM(id) → soft delete with undo token
// UNDO_REMOVE_CHECKLIST_ITEM(token) → restore
```

### Build order
1. Implement `checklist.ts`.
2. Wire into `engine/index.ts`.
3. Build `ChecklistTab`: render confirmed group first, then to_be_confirmed; `TOGGLE_CHECKLIST_ITEM` on checkbox; `EDIT_CHECKLIST_ITEM` on blur; "Add item" ghost button; remove icon with undo toast.
4. Wire "Copy checklist" via `useCopy`.
5. Write `checklist.test.ts`.

### Edge cases and validation rules
| Case | Behaviour |
|---|---|
| No deliverable/feature/scope findings at all | Only "To be confirmed" items; empty state if even those are absent: "No deliverables were confirmed. Add items, or answer the questions to confirm them." |
| User removes a generated item | Soft-removed; undo toast for 8 s; re-run regenerates it unless the user edits |
| User adds a custom item | `status: "user_added"`; never overwritten by a re-run |
| Checklist is empty after all removes | Empty state with "Add item" button |
| Tick a "To be confirmed" item | Allowed; `is_done: true`; "To be confirmed" chip stays |

### Acceptance criteria
- [ ] Confirmed scope/deliverable/feature findings each produce a `status: "confirmed"` checklist item.
- [ ] Unaddressed deliverable/feature/size decisions produce `status: "to_be_confirmed"` items.
- [ ] Ticking an item applies strikethrough and updates the counter.
- [ ] Removing an item shows an undo toast; undo restores it.
- [ ] "Add item" creates an empty row and moves focus into it.
- [ ] "Copy checklist" produces `[ ]` / `[x]` per line plain text.
- [ ] Empty state renders when no items exist.

### PLAN.md tasks to tick on completion
- [ ] 5.3 (checklist.ts), 5.4 (ChecklistTab, Checkbox)

---

## F11 — Client questions (M11)

### What it does
Generates one prioritised question per Unclear or Missing decision topic. Questions are
grouped Ask first / Ask next / Can wait. The user selects which to include, edits wording,
and copies the final list to send to the client. This is the product's primary output.

### User stories covered
- *As a freelancer, I want a short, prioritised list of questions for the client, so that I can
  clear up the most important gaps first.*
- *As a student, I want to see which standard questions apply to a typical request, so that I
  learn what a complete brief needs.*

### Screen and components (DESIGN.md S5)
| Element | Component | Notes |
|---|---|---|
| Questions tab | `QuestionsTab` | Inside tab bar on S2 |
| Question card | `QuestionCard` | Checkbox, priority badge, editable text, "Why we ask" line, remove button |
| Priority group headings | inline | "Ask first", "Ask next", "Can wait" (caption, uppercase, muted) |
| Greeting editable | `EditableField` | Above the question list; prepended to copied output |
| Copy button | `Button` (Primary) | **The only Primary button on this screen** (DESIGN.md S5) |
| Copy bar | `CopyBar` | Sticky on mobile; counter + Copy button |
| Selection counter | inline, `aria-live` | "6 selected of 8" |

### Database tables
None — MVP only. Priority defaults mirror `DATABASE.md §011_reference_data.sql` but live in `src/engine/rules/questionBank.ts`.

### API endpoints
None — MVP only.

### Engine function (`src/engine/questions.ts`)
```ts
// For each Unclear or Missing finding:
//   look up its decision_type in questionBank.ts for wording and priority
//   one question per decision_type_id (deduplication)
//   sort: ask_first → ask_next → can_wait
// Returns Question[]
```

### State shape
```ts
draft: {
  questions: Question[]
} | null
// TOGGLE_QUESTION(id) → is_selected toggle
// EDIT_QUESTION(id, text) → question_text update
// REMOVE_QUESTION(id) → soft delete
// EDIT_GREETING(text) → draft greeting text
```

### Build order
1. Populate `src/engine/rules/questionBank.ts` with wording and priority for all 11 decision types.
2. Implement `questions.ts`.
3. Wire into `engine/index.ts`.
4. Build `QuestionCard`.
5. Build `QuestionsTab` with priority groups, greeting editable, selection counter.
6. Build `CopyBar` with sticky mobile behaviour.
7. Wire `useCopy` with `formatQuestions(questions, greetingText)`.
8. Disable Copy button when zero questions are selected; add helper text "Select at least one question to copy."

### Edge cases and validation rules
| Case | Behaviour |
|---|---|
| Zero questions (very detailed request) | Empty state: "Nothing important is missing. You can start work, or check the Brief tab once more." Copy button absent or disabled |
| Zero selected questions | Copy button disabled; helper text shown |
| User removes all questions | Same as zero questions empty state |
| User edits question text | `question_text` updated; copy uses edited text |
| Two findings for the same decision type | One question only; `questions.ts` deduplicates by `decision_type_id` |

### Acceptance criteria
- [ ] One question per decision topic maximum.
- [ ] Questions are grouped Ask first → Ask next → Can wait.
- [ ] Copy produces greeting + numbered questions for selected items only.
- [ ] Copy button is disabled when no questions are selected.
- [ ] Deselecting all questions shows the helper text.
- [ ] Greeting text is editable and prepended to the copied output.
- [ ] `questions.test.ts` asserts no two questions share a `decision_type_id`.
- [ ] `questions.test.ts` asserts priority order is correct.

### PLAN.md tasks to tick on completion
- [ ] 4.3 (questions.ts), 4.5 (wire into engine), 4.9 (QuestionCard, QuestionsTab, CopyBar)

---

## F12 — Edit and copy (M12)

### What it does
Every field in the brief, checklist and questions list is editable. Each tab has a copy
button that produces clean plain text. A re-run after edits shows a warning modal. This keeps
the user in control — the product suggests, the user decides.

### User stories covered
- *As a studio owner, I want to edit the brief, checklist and questions, so that I can correct
  the tool and add my own context.*
- *As a freelancer, I want to copy the result with one click, so that I can paste it into
  email, chat or a document.*

### Screen and components (DESIGN.md S3, S4, S5, S7)
| Element | Component | Notes |
|---|---|---|
| Editable brief fields | `EditableField` inside `BriefFieldCard` | F9 |
| Editable checklist items | Inline text in checklist rows | F10 |
| Editable question text | `EditableField` inside `QuestionCard` | F11 |
| Copy brief | `Button` (Secondary) | F9 |
| Copy checklist | `Button` (Secondary) | F10 |
| Copy questions | `Button` (Primary) | F11 |
| Toast feedback | `Toast` (Success) | "Copied" for 2 s |
| Clipboard fallback | `Modal` with read-only `<textarea>` | When `navigator.clipboard` fails |
| Re-run modal | `Modal` (`alertdialog`) | "Replace your edits?" — only on re-run with edits |

### Database tables
None — MVP only.

### API endpoints
None — MVP only.

### Format functions (`src/engine/format.ts`)
```ts
formatBrief(fields: BriefField[]): string
// "Deliverable: 5-page website\nSize or scope: 5 pages\n..."
// null values → "To be confirmed"

formatChecklist(items: ChecklistItem[]): string
// "[ ] Website (5 pages)\n[x] Photos supplied by client\n..."

formatQuestions(questions: Question[], greetingText: string): string
// "Hi, a few questions before I start:\n\n1. What is the deadline?\n2. ..."
// only is_selected questions, in sort_order
```

### `useCopy` hook
```ts
// navigator.clipboard.writeText(text)
//   success → button shows "Copied" for 2 s, Success toast
//   failure → Error toast + open copyFallback modal with text in read-only textarea
```

### State shape
```ts
hasEdits: boolean        // true once any EDIT_* action fires
openModal: "copyFallback" | "replaceEdits" | "privacy" | null
```

### Build order
1. Implement `format.ts` with all three formatters.
2. Implement `useCopy` hook (clipboard write, 2 s feedback, toast, fallback modal).
3. Build `Toast` component (queue of up to 3, `aria-live="polite"`).
4. Build `Modal` component (`dialog` / `alertdialog`, focus trap, Escape to close, bottom sheet on mobile).
5. Build `ReplaceEditsModal`: "Replace your edits?" alertdialog; "Keep my edits" closes; "Replace and review again" dispatches `REVIEW_START`.
6. Wire copy buttons in `BriefTab`, `ChecklistTab`, `QuestionsTab`.
7. Write `format.test.ts`.
8. Write `EditAndCopy.test.tsx`: edit a field → hasEdits; press Review → modal; both modal paths work.

### Edge cases and validation rules
| Case | Behaviour |
|---|---|
| Clipboard API unavailable | Fallback modal opens immediately; no error toast first |
| Re-run with no edits | No modal; runs directly |
| Re-run with edits → "Keep my edits" | Modal closes; state unchanged |
| Re-run with edits → "Replace" | `REVIEW_START` fires; draft reset from new result |
| Copy with nothing to copy (empty questions) | Copy button is disabled (F11 handles this) |

### Acceptance criteria
- [ ] All brief fields, checklist items, and question texts are editable.
- [ ] Any edit sets `state.hasEdits = true`.
- [ ] "Copy" on each tab produces the correct plain-text format.
- [ ] Copy success: button shows "Copied" for 2 s and a toast appears.
- [ ] Copy failure: fallback modal opens with the text in a selectable `<textarea>`.
- [ ] Re-running with edits opens the "Replace your edits?" modal.
- [ ] "Keep my edits" closes the modal; "Replace" re-runs the analysis.
- [ ] `format.test.ts` passes for all three formatters.
- [ ] `EditAndCopy.test.tsx` passes.

### PLAN.md tasks to tick on completion
- [ ] 4.4 (format.ts), 4.10 (Toast, Modal, copy fallback), 4.11 (ReplaceEditsModal)

---

## F13 — Privacy and honesty notices (M13)

### What it does
Two complementary notices: (1) the text stays in the browser — no server ever receives it;
(2) the labels are suggestions — the user must check each one. Both must be always visible,
not buried in settings.

### User story covered
- *As a freelancer handling confidential requests, I want to know the text stays in my browser,
  so that I can use it with real client messages.*

### Screen and components (DESIGN.md S1, S2, S7)
| Element | Component | Location | Notes |
|---|---|---|---|
| Privacy pill | inside `Navbar` | Every screen | Lock icon + "Stays in your browser"; opens PrivacyModal on click |
| Privacy modal | `PrivacyModal` | `dialog` | Full explanation: no server, no storage, no analytics |
| Helper line under textarea | inside `TextArea` | S1 | "Your text stays in this browser." (`--text-body-sm`, muted) |
| Footer note | `Footer` | Every screen | "Labels are suggestions for you to check. They are not a substitute for confirming with your client." |
| First-review notice | `FirstReviewNotice` | S2, top of Findings tab | Dismissible info notice; shown once per session |

### Database tables
None — MVP only.

### API endpoints
None — MVP only.

### State shape
```ts
dismissedFirstNotice: boolean  // DISMISS_FIRST_NOTICE → true; resets on tab refresh
openModal: "privacy" | null    // OPEN_MODAL("privacy") / CLOSE_MODAL
```

### Build order
1. Add privacy pill to `Navbar.tsx`: lock icon + text; `onClick` → `OPEN_MODAL("privacy")`.
2. Implement `PrivacyModal.tsx`: dialog; "Your text never leaves this browser tab." paragraph; lists what is not stored (no server, no analytics, no AI API); close button.
3. Confirm `Footer` already includes the honesty note (from Phase 1 layout build).
4. Add helper text under the textarea in `TextArea` (already in DESIGN.md S1 spec).
5. Implement `FirstReviewNotice.tsx`: dismissible `Notice` (info); "Labels are suggestions. Check each one against the client's words." "Got it" ghost button → `DISMISS_FIRST_NOTICE`; hidden after dismissed.
6. Wire `FirstReviewNotice` at the top of `FindingsTab` gated on `!state.dismissedFirstNotice`.

### Edge cases and validation rules
| Case | Behaviour |
|---|---|
| Privacy modal keyboard | Focus trapped inside; Escape and close button both close it; focus returns to the pill |
| First-review notice dismissed | `dismissedFirstNotice: true`; not shown again this session; resets on page refresh |
| First-review notice on re-run | If dismissed in a previous review this session, stays dismissed |
| Screen reader | Modal has `role="dialog"`, `aria-modal="true"`, `aria-labelledby` pointing to its heading |

### Acceptance criteria
- [ ] Privacy pill visible in navbar on every screen; click opens the privacy modal.
- [ ] Privacy modal explains no server, no storage, no analytics. Closes with Escape and close button. Focus trapped.
- [ ] Helper text "Your text stays in this browser." visible under the textarea on S1.
- [ ] Footer note present on every screen.
- [ ] First-review notice appears on the first completed review and disappears after "Got it".
- [ ] First-review notice does not reappear on subsequent reviews in the same session.
- [ ] `a11y.test.tsx` passes with zero axe violations for all notice and modal elements.

### PLAN.md tasks to tick on completion
- [ ] 6.1 (PrivacyModal, FirstReviewNotice, Navbar pill)

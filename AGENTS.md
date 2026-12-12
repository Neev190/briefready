# AGENTS.md — AI Coding Assistant Rulebook

## Project summary

BriefReady turns a vague client request into a structured brief, a deliverables checklist,
and a prioritised question list. The MVP is a static React + TypeScript single-page app with
a pure in-browser analysis engine — no backend, no database, no external API calls. A
post-MVP server phase (PostgreSQL, REST API) is designed but not yet built. The codebase
belongs to Thehood: Suhrid Sinha, Abhay Singh, Tushar Sinha.

## Source-of-truth files (highest priority first)

1. `PRD.md` — what the product must do and why
2. `DESIGN.md` — UI tokens, components, and interaction rules
3. `ARCHITECTURE.md` — folder structure, data flow, tech stack, and naming conventions
4. `DATABASE.md` — schema, migrations, RLS rules (post-MVP only)
5. `API.md` — endpoint contracts, auth, error format (post-MVP only)

A later file in this list never overrides an earlier one. If they conflict, stop and ask.

---

## DO

- **Follow the folder structure** in `ARCHITECTURE.md §3` exactly. New engine code goes in
  `src/engine/`, new screens in `src/features/`, shared UI in `src/components/`.
- **Reuse existing components** before creating new ones. Check `src/components/` and
  `src/features/` first.
- **Write small, focused functions.** One function does one thing. Keep files under ~200 lines;
  split when larger (ARCHITECTURE.md §7.2).
- **Comment complex logic.** Explain *why*, not *what*. Every rule table in `engine/rules/`
  gets a one-line comment per entry group.
- **Handle errors and loading states** in every async path and every engine call. Use the
  error boundary, dispatch `REVIEW_FAILURE`, show the correct banner — never swallow silently
  (ARCHITECTURE.md §6).
- **Keep the engine pure.** `src/engine/` must never import from `components/`, `features/`,
  `state/`, or `hooks/`. No DOM, no network, no `Date`, no randomness inside engine functions.
- **Use only tokens from `DESIGN.md`.** No raw hex values, no raw `px` outside the defined
  scales, no new font names in any CSS file.
- **Write a test or fixture** for every engine change. Update `tests/fixtures/expected/` when
  expected output changes.
- **Use Conventional Commits:** `feat(scope): …`, `fix(scope): …`, `test(scope): …`.

---

## DO NOT

- **Do not change the tech stack.** React 18, TypeScript, Vite, plain CSS Modules, Vitest,
  Lucide, Fontsource. No new frameworks, no SSR, no CSS-in-JS.
- **Do not add a library without asking first.** State the library name, what it replaces, and
  why the existing stack cannot do it. Wait for approval.
- **Do not add a backend or database to the MVP.** The MVP is browser-only by design
  (PRD §6, ARCHITECTURE.md §2). `DATABASE.md` and `API.md` describe a future phase.
- **Do not modify the database schema without updating `DATABASE.md`** — including the ER
  diagram, indexes, RLS rules, migration files, and seed data.
- **Do not add or change an API endpoint without updating `API.md`** — including the
  endpoint-to-feature map in §18.
- **Do not delete or rewrite working code unless explicitly asked.** Refactors and clean-ups
  need a clear request; do not bundle them into unrelated changes.
- **Do not hardcode secrets, tokens, API keys, or credentials** anywhere in the codebase.
  Build-time limits go in `src/config.ts`; deployment secrets go in the host's secret store.
- **Do not use `dangerouslySetInnerHTML`.** It is banned in the ESLint config.
- **Do not log user text** (`console.log`, error trackers, analytics). Privacy is enforced by
  construction (ARCHITECTURE.md §6.3).

---

## Workflow

1. **Plan.** State what you will change, which files are affected, and which source-of-truth
   sections apply. If anything in the request conflicts with a source-of-truth file, stop here
   and ask before writing a single line of code.
2. **Code.** Make the smallest change that satisfies the request. Follow all DO and DO NOT
   rules above.
3. **Summarise.** After the change, write three to five bullet points: what changed, what was
   not touched, and what to test or verify next.

---

## Conflict rule

If a request asks you to do something that contradicts `PRD.md`, `DESIGN.md`,
`ARCHITECTURE.md`, `DATABASE.md`, or `API.md` — **stop and quote the conflicting rule,
then ask the user how to proceed.** Do not silently comply and do not unilaterally update a
source-of-truth file without being asked.

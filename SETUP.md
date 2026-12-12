# BriefReady: SETUP.md — Local Development Setup

| | |
|---|---|
| **Product** | BriefReady |
| **Stack** | React 18 + TypeScript + Vite (static site, no backend, no database) |
| **Sources** | `ARCHITECTURE.md`, `README.md` |

> **Important:** BriefReady is a browser-only static app. There is no backend, no database and no server process to run. Everything — the review engine, state, and all processing — runs inside the browser tab. If you are looking for database migrations or API server setup, see `DATABASE.md` and `API.md`, which describe a **post-MVP** phase that has not been built yet.

---

## Contents

1. [Prerequisites](#1-prerequisites)
2. [Clone the repository](#2-clone-the-repository)
3. [Install dependencies](#3-install-dependencies)
4. [Environment variables](#4-environment-variables)
5. [Start the dev server](#5-start-the-dev-server)
6. [Run the tests](#6-run-the-tests)
7. [Other useful commands](#7-other-useful-commands)
8. [Common errors and fixes](#8-common-errors-and-fixes)

---

## 1. Prerequisites

BriefReady needs only **Node.js** and **npm**. No Python, no database, no Docker.

| Tool | Minimum version | Recommended | Check command |
|---|---|---|---|
| Node.js | 18.0.0 | 20 LTS | `node --version` |
| npm | 9.0.0 | bundled with Node 20 | `npm --version` |
| Git | any recent | 2.40+ | `git --version` |

### Install Node.js

**Windows**
Download the LTS installer from [nodejs.org](https://nodejs.org) and run it. Tick "Add to PATH" during installation.

```powershell
# Verify after install (open a new terminal)
node --version   # should print v20.x.x or v18.x.x
npm --version    # should print 9.x.x or 10.x.x
```

**macOS**
```bash
# Using Homebrew (recommended)
brew install node@20
brew link node@20

# Verify
node --version
npm --version
```

**Linux (Ubuntu/Debian)**
```bash
# Using NodeSource
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# Verify
node --version
npm --version
```

> **Using nvm?** Run `nvm install 20 && nvm use 20`. An `.nvmrc` file in the repo root pins the version automatically if you have `nvm` shell integration enabled.

---

## 2. Clone the repository

```bash
git clone https://github.com/thehood/briefready.git
cd briefready
```

**Windows (PowerShell)**
```powershell
git clone https://github.com/thehood/briefready.git
cd briefready
```

> Replace the URL with the actual repository URL once it is confirmed. The repo owner and URL are PRD open question 6.

---

## 3. Install dependencies

```bash
npm install
```

This installs React, Vite, TypeScript, Vitest, ESLint, Prettier, lucide-react, the three Fontsource font packages, and all dev tooling. No other install step is needed.

**Expected output (last few lines):**
```
added 312 packages in 18s
```

The exact package count will differ once `package.json` is finalised during Phase 1 of the build. If you see errors instead, go to [Section 8 — Common errors](#8-common-errors-and-fixes).

---

## 4. Environment variables

**No `.env` file is required to run the project.** Every variable has a safe default in `src/config.ts`. The app builds and runs correctly with no environment file at all.

If you want to override a default:

**Windows (PowerShell)**
```powershell
Copy-Item .env.example .env
```

**macOS / Linux**
```bash
cp .env.example .env
```

Then open `.env` in any editor and adjust values:

```dotenv
# .env — all values are optional; defaults shown below

# Maximum characters the engine will analyse in one review
VITE_MAX_INPUT_CHARS=8000

# Minimum characters required before the Review button activates
VITE_MIN_INPUT_CHARS=20

# Version shown in the footer (CI sets this automatically from the git tag)
VITE_APP_VERSION=dev

# Base path — only change this if deploying to a sub-path (e.g. GitHub Pages)
# VITE_BASE_PATH=/briefready/
```

**Rules that must not be broken:**
- Never put a secret, API key, token or credential in a `VITE_` variable. Everything with that prefix is bundled into the JavaScript that ships to every visitor.
- `.env` is git-ignored. `.env.example` is committed and should stay accurate.

---

## 5. Start the dev server

```bash
npm run dev
```

Vite starts and prints something like:

```
  VITE v5.x.x  ready in 320 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: http://192.168.x.x:5173/
  ➜  press h + enter to show help
```

Open **[http://localhost:5173](http://localhost:5173)** in your browser.

The server supports **Hot Module Replacement (HMR)** — saving any file in `src/` updates the browser instantly without a full reload.

### Stop the server

Press `Ctrl + C` in the terminal.

### Use a different port

```bash
npm run dev -- --port 3000
```

### Expose to your local network (for testing on a phone)

```bash
npm run dev -- --host
```

---

## 6. Run the tests

### All tests

```bash
npm test
```

Runs the full Vitest suite: engine unit tests, UI component tests, and accessibility (axe) tests. Exits with code 0 on pass.

### Watch mode (re-runs on file save — use during development)

```bash
npm run test:watch
```

### Coverage report

```bash
npm run test:coverage
```

Output goes to `coverage/` in the project root. Open `coverage/index.html` in a browser to browse it.

**Windows (PowerShell)**
```powershell
npm run test:coverage
Start-Process coverage/index.html
```

**macOS**
```bash
npm run test:coverage
open coverage/index.html
```

**Linux**
```bash
npm run test:coverage
xdg-open coverage/index.html
```

### Run a single test file

```bash
npm test -- tests/engine/guard.test.ts
```

### Run tests matching a name pattern

```bash
npm test -- --reporter=verbose -t "evidence guard"
```

### End-to-end tests (Playwright — optional)

The Playwright spec requires the app to be deployed or running locally on a known URL. It is optional for the MVP (see `ARCHITECTURE.md §12`).

```bash
# Install Playwright browsers (first time only)
npx playwright install

# Run the E2E spec
npm run test:e2e
```

---

## 7. Other useful commands

| Goal | Command |
|---|---|
| Build for production | `npm run build` |
| Preview the production build locally | `npm run preview` |
| Type-check without emitting files | `npm run typecheck` |
| Lint all source files | `npm run lint` |
| Auto-fix lint violations | `npm run lint -- --fix` |
| Check formatting (CI mode) | `npm run format:check` |
| Auto-format all files | `npm run format` |

### Production build

```bash
npm run build
```

Output goes to `dist/`. The folder contains plain static files (HTML, JS, CSS, fonts) that any host can serve. Verify the build before deploying:

```bash
npm run preview
# Opens a local server at http://localhost:4173
```

### Type-check

```bash
npm run typecheck
```

Runs `tsc --noEmit` with strict mode. Exits 0 only if the entire codebase is type-correct. Run this before every pull request.

---

## 8. Common errors and fixes

---

### Error 1 — `node: command not found` or `npm: command not found`

**Symptom**
```
bash: node: command not found
```

**Cause:** Node.js is not installed, or it was installed but not added to `PATH`.

**Fix (Windows):** Reinstall from [nodejs.org](https://nodejs.org) and tick "Add to PATH". Then open a **new** PowerShell window.

**Fix (macOS/Linux):**
```bash
# Check if node is installed somewhere unexpected
which node || ls /usr/local/bin/node

# If using nvm, activate it
export NVM_DIR="$HOME/.nvm"
source "$NVM_DIR/nvm.sh"
nvm use 20
```

---

### Error 2 — Node version too old

**Symptom**
```
error @vitejs/plugin-react@4.x: The engine "node" is incompatible with this module.
Expected version ">=18". Got "16.x.x"
```

**Cause:** Installed Node.js is older than 18.

**Fix:**
```bash
# With nvm
nvm install 20
nvm use 20
npm install

# Without nvm — download the LTS installer from nodejs.org and reinstall
```

---

### Error 3 — `npm install` fails with `EACCES` permission error

**Symptom**
```
npm warn checkPermissions Missing write access to /usr/local/lib/node_modules
npm error code EACCES
```

**Cause:** npm is trying to write to a system directory it does not own.

**Fix — do not use `sudo npm install`.** Fix the ownership instead:

```bash
# macOS/Linux — fix npm's default directory
mkdir -p "$HOME/.npm-global"
npm config set prefix "$HOME/.npm-global"
export PATH="$HOME/.npm-global/bin:$PATH"
# Add the export line to ~/.bashrc or ~/.zshrc to persist it

# Then re-run
npm install
```

**Windows:** Run PowerShell as Administrator, or move the project to a folder inside your user directory (e.g. `C:\Users\YourName\projects\briefready`).

---

### Error 4 — `npm install` fails with `ERESOLVE` peer dependency conflict

**Symptom**
```
npm error code ERESOLVE
npm error ERESOLVE unable to resolve dependency tree
```

**Cause:** A package requires a peer dependency at a version that conflicts with another package.

**Fix:**
```bash
# Delete the lockfile and node_modules, then reinstall cleanly
# Windows (PowerShell)
Remove-Item -Recurse -Force node_modules
Remove-Item package-lock.json
npm install

# macOS / Linux
rm -rf node_modules package-lock.json
npm install
```

If the conflict persists, check that your Node.js version matches the prerequisite in Section 1.

---

### Error 5 — Port 5173 is already in use

**Symptom**
```
error when starting dev server:
Error: listen EADDRINUSE: address already in use :::5173
```

**Cause:** Another process (a previous `npm run dev` that was not stopped cleanly, or another Vite project) is using port 5173.

**Fix — option A: use a different port**
```bash
npm run dev -- --port 3000
```

**Fix — option B: kill the process on 5173**

```powershell
# Windows (PowerShell)
netstat -ano | findstr :5173
# Note the PID in the last column, then:
taskkill /PID <PID> /F
```

```bash
# macOS / Linux
lsof -ti :5173 | xargs kill -9
```

---

### Error 6 — TypeScript errors on `npm run dev` or `npm run build`

**Symptom**
```
src/engine/types.ts:12:5 - error TS2322: Type 'string' is not assignable to type 'Label'.
```

**Cause:** A type error in the source code. Vite still builds in many cases but `npm run typecheck` and `npm run build` will both fail.

**Fix:** Run the type-checker to see all errors at once:
```bash
npm run typecheck
```
Fix each reported error before pushing. Never use `// @ts-ignore` without a comment explaining why (see `AGENTS.md`).

---

### Error 7 — ESLint fails with `Parsing error: Cannot find module '@typescript-eslint/parser'`

**Symptom**
```
Oops! Something went wrong! :(
ESLint: 8.x.x
Parsing error: Cannot find module '@typescript-eslint/parser'
```

**Cause:** `node_modules` is incomplete or the wrong version of ESLint was installed.

**Fix:**
```bash
# Windows (PowerShell)
Remove-Item -Recurse -Force node_modules
npm install

# macOS / Linux
rm -rf node_modules
npm install
```

---

### Error 8 — Vitest cannot find test files

**Symptom**
```
No test files found, exiting with code 1
```

**Cause:** The project has not been scaffolded yet (Phase 1 of `PLAN.md` is incomplete), or the `vitest.config.ts` `include` glob does not match the test file location.

**Fix — if the project is not yet scaffolded:**
Follow Phase 1 tasks in `PLAN.md`. Test files live under `tests/` and are created as part of the build.

**Fix — if test files exist but are not found:**
```bash
# Check what Vitest resolves
npm test -- --reporter=verbose

# Confirm the file exists where you think it does
# Windows (PowerShell)
Get-ChildItem -Recurse -Filter "*.test.ts" | Select-Object FullName

# macOS / Linux
find . -name "*.test.ts" -not -path "*/node_modules/*"
```

Ensure the filename ends in `.test.ts` or `.test.tsx` (Vitest's default pattern) and is not inside `node_modules`.

---

### Error 9 — `npm run build` fails with `vite: command not found`

**Symptom**
```
sh: vite: command not found
```

**Cause:** `node_modules/.bin/vite` is missing because `npm install` was not run, or `node_modules` was deleted.

**Fix:**
```bash
npm install
npm run build
```

---

### Error 10 — HMR (hot reload) not working in the browser

**Symptom:** Saving a file does not update the browser. The terminal shows no errors.

**Cause:** Browser extensions (ad blockers, privacy tools) sometimes block the WebSocket that Vite uses for HMR.

**Fix — option A:** Open `http://localhost:5173` in a private/incognito window where extensions are disabled.

**Fix — option B:** Disable extensions one by one to identify the blocker.

**Fix — option C:** Force a manual reload (`Ctrl + Shift + R` / `Cmd + Shift + R`). HMR being broken does not affect the production build.

---

## Appendix: verify the full setup in one sequence

Run these commands in order. Each should exit with code 0.

```bash
node --version          # >= 18.0.0
npm --version           # >= 9.0.0
npm install             # no errors
npm run typecheck       # no TypeScript errors
npm run lint            # no ESLint errors
npm test                # all tests pass
npm run build           # dist/ folder created
npm run preview         # opens http://localhost:4173
```

**Windows (PowerShell) — same commands, one block:**
```powershell
node --version
npm --version
npm install
npm run typecheck
npm run lint
npm test
npm run build
npm run preview
```

If every command passes, your local setup is complete and matches the CI pipeline defined in `.github/workflows/ci.yml`.

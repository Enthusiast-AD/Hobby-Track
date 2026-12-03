---
name: hobby-track
description: Project memory and architectural invariants for Commit (Hobby-Track), covering the backend API, web frontend, and global commit-tui CLI/TUI package. Read before modifying any part of the repo.
---

# Commit (Hobby-Track) — Project Skill

Commit is a developer-first habit tracker synced across three packages under `/Volumes/Main/Coding/Projects/Hobby-Track`:

- `backend/` — Express 5 + Mongoose REST API (`/api/v1/*`), deployable locally or on Vercel.
- `frontend/` — React 19 + Vite + Tailwind CSS v4 web application.
- `cli/` — Publishable global npm package (`commit-tui`, binary `commit`) providing an interactive full-screen TUI and direct CLI subcommands backed by the same `/api/v1` API.

## 1. Visual & Frontend Invariants (`frontend/`)

- **Color & Theme**: Seamless **Top Black → Mid Blue → Bottom White** radial gradient (`.commit-landing-bg` on marketing/about pages; `.commit-app-bg` inside authenticated/auth views).
- **Text Contrast Protection**: All interactive content over the blue/dark gradient stops sits on `.commit-surface` (`rgba(7, 11, 20, 0.84)`) or `.commit-surface-elevated` (`rgba(10, 15, 28, 0.92)`) with `backdrop-filter: blur(...)`. Lower white sections on the landing page switch to `#090d16` dark ink and `.commit-surface-light`. Never place low-contrast muted text directly on mid-blue stops.
- **Typography**:
  - Headings (`h1`–`h4`, `.font-heading`): `Roobert` with `Plus Jakarta Sans` geometric fallback (`--font-heading`, `-0.025em` tracking).
  - Body: `Inter` (`--font-sans`).
  - Metrics, streaks, terminal snippets: `JetBrains Mono` (`--font-mono`, `tabular-nums`).
- **Hard Bans**:
  - **No cursive fonts.**
  - **No slop badges** or generic pill spam.
  - **No background grids** (no CSS line/dot grids anywhere).
  - **No purple/pink AI gradients, sparkles, or loud cartoon emojis.**
- **Motion & UI Libraries**:
  - `torph/react` (`TextMorph`) for smooth single-line text/counter swaps (`Commit today` ↔ `Committed today`, `Copy` ↔ `Copied`, live counters). **Never wrap multi-line paragraphs in `TextMorph`** — `torph` renders non-wrapping inline spans that overflow horizontally.
  - `border-beam` (`BorderBeam`) for subtle animated border highlights on focal frames (`StageDemo`, Focus Timer when active, Auth cards, Final Wrapped card). Always pass `className="w-full block"` when wrapping grid/flex children so width stays bounded.
  - Motion tokens in `frontend/src/styles/transitions.css` sourced from `.agents/skills/transitions-dev` (`--ease-smooth-out`, `--duration-quick`, `--duration-fast`, `@media (hover: hover)`, `@media (prefers-reduced-motion: reduce)`).
- **Navigation & UX Shell**:
  - Authenticated pages (`Dashboard`, `FocusMode`, `MonthlyWrapped`, `Profile`) use the persistent Left Sidebar in `frontend/src/components/AppShell.jsx` (with mobile slide-over drawer) and `HowItWorksModal` for onboarding/concept clarity (Archive pauses without losing matrix history; Delete removes permanently).
  - Landing page includes the `#about` section directly (`/about` redirects to `/#about`), an unclipped side-by-side `StageDemo`, and a full-width edge-to-edge CSS Grid `ContributionGraph`.
  - Habit creation/editing uses the Linear-style composer in `frontend/src/components/HabitForm.jsx` (borderless title/notes, property chip popovers, `Create more` toggle, `⌘↵` submit).
- **Contribution Graph (`frontend/src/components/ContributionGraph.jsx`)**:
  - Linear-style 53-week × 7-day Sunday-to-Saturday matrix built in `frontend/src/utils/dateHelpers.js`.
  - 5-step cobalt-blue palette (`white/[0.045]`, `#172554`, `#1d4ed8`, `#3b82f6`, `#93c5fd`).
  - Accepts `demoData` so the Landing Page renders the real interactive component without network calls.
- **Stageshow Landing Demo (`frontend/src/components/landing/StageDemo.jsx` + `stage-demo.css`)**:
  - Keep self-contained in these 2 files. Do NOT copy a `kit/` folder into `frontend/src/`.
- **Monthly Wrapped (`frontend/src/components/WrappedViewer.jsx`)**:
  - Shared viewer for private (`/wrapped`) and public (`/wrapped/share/:username/:year/:month`) routes. Keep clean, data-driven, and aligned with the Black/Blue/White theme.

## 2. Backend Security & API Invariants (`backend/`)

- **Auth & Token Revocation**:
  - `backend/src/middlewares/auth.middleware.js` (`verifyJWT`) verifies `JWT_SECRET` and matches `decodedToken.tokenVersion === user.tokenVersion`.
  - Google OAuth users are created without a `password` field (`googleLogin` verifies `email_verified`).
  - CLI auth endpoints: `GET /api/v1/auth/me`, `POST /api/v1/auth/cli-token` (90-day named CLI JWT persisted as metadata in `user.cliTokens` with `jti`), `GET /api/v1/auth/cli-tokens` (list active tokens), `DELETE /api/v1/auth/cli-tokens/:tokenId` (revoke individual token), and `POST /api/v1/auth/revoke-tokens` (clears `cliTokens` and increments `tokenVersion`).
- **Privacy & Ownership**:
  - Public profile (`GET /api/v1/users/u/:username`) MUST use an explicit field allowlist (`username fullName avatar currentMotive createdAt`) and never leak `email`, `password`, `googleId`, or `tokenVersion`.
  - Activity logging (`POST /api/v1/activity/log`) derives `userId` from `req.user._id` and enforces `Habit.findOne({ _id: habitId, userId })` to prevent IDOR.
  - Habit `title` is encrypted at rest with AES-256-GCM (`backend/src/utils/crypto.js`). **Important:** Any `.lean()` Mongoose query that populates `habitId.title` (e.g. `computeMonthlyWrapped`, `getFocusStats`) bypasses Mongoose getters and MUST explicitly call `decrypt(title)`.
- **Timezone & Date Contract**:
  - Clients pass `localDate=YYYY-MM-DD` (via `en-CA`) for check-ins (`POST /api/v1/activity/log`), undo (`DELETE /api/v1/activity/log/:habitId/today`), and habit status (`GET /api/v1/habits?localDate=...`).
  - Wrapped endpoints accept `?tzOffset=<minutes>` (`new Date().getTimezoneOffset()`) so peak activity hours reflect the user's local time from `createdAt`.
- **Database**:
  - `backend/src/db/index.js` caches the connection promise for serverless concurrency and never calls `process.exit(1)` inside request handling.

## 3. Global CLI & TUI (`cli/`)

- Entry binary: `cli/bin/commit.js` (`commit` / `commit-tui`). Running `commit` with no arguments launches the full-screen alternate-buffer TUI (`cli/src/tui/app.js`).
- Config stored at `~/.config/commit/config.json` (or `COMMIT_CONFIG_DIR`) with `0o600` permissions; supports `COMMIT_API_URL` and `COMMIT_TOKEN` env overrides.
- Non-interactive commands: `login`, `logout`, `whoami`, `ls`, `add`, `check`, `undo`, `timer`, `wrapped`, `config`.

## 4. Verification Commands

- Backend syntax check: `find backend/src -name '*.js' -exec node --check {} +`
- CLI syntax & help check: `find cli -maxdepth 4 -name '*.js' -not -path '*/node_modules*' -exec node --check {} + && node cli/bin/commit.js --help`
- Frontend lint & build: `npm --prefix frontend run lint && npm --prefix frontend run build`

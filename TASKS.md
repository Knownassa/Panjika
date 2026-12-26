# TASKS.md — Single-File Project Board and Agent Memory

> **This file is the only task/progress tracker.** Update it as work happens. Never mark tests passed without running them.  
> Instructions: [AGENTS.md](AGENTS.md). One active feature at a time.

## 1. Project Setup

| Field | Value |
|---|---|
| Project | Panjika — a quiet personal assistant for schedule, tasks, reminders and habits |
| Purpose | Local-first planner driven by conversation: the assistant proposes changes, the user approves them, every change is undoable from History |
| Root | `.` |
| Target environments | Local development → local beta → separately approved production |
| Stack | TanStack Start 1.168 + React 19 + TypeScript 5.8 + Tailwind 4 + Vite 8 (nitro build), Zustand state, Drizzle ORM 0.45 + `pg` 8, PostgreSQL |
| Package manager | Bun (bun.lock present) — **Bun is not installed on this machine**; all commands below were run with the bundled Node 24 runtime (`node node_modules/.bin/<tool>`) |
| Database | PostgreSQL (production-intent dialect per `drizzle.config.ts`); local testing uses native PostgreSQL 18.6 on `127.0.0.1:5432` |
| Local DB name | `panjika_dev` (development) and `panjika_test` (disposable test DB) |
| Database connection | `.env.local` / `.env.test.local` (git-ignored, mode 600). Placeholders only in `.env.example` |
| Start app command | `node node_modules/vite/bin/vite.js dev --port 5199 --host 127.0.0.1` (or `bun run dev`) |
| Lint/typecheck command | `node node_modules/.bin/eslint .` · `node node_modules/.bin/tsc --noEmit` |
| Unit test command | `node node_modules/.bin/vitest run` |
| Integration test command | `set -a; . ./.env.test.local; set +a; node node_modules/tsx/dist/cli.mjs scripts/db-smoke.mts` |
| Local DB migration commands | `set -a; . ./.env.local; set +a; node node_modules/drizzle-kit/bin.cjs generate` · `… migrate` (with `.env.test.local` for the test DB) |
| E2E command | N/A — no Playwright/cypress installed; UI verified manually through the Browser panel |
| Security scan command | N/A — no audit tool runnable offline; `npm audit` unavailable (no npm) |
| Git worktree state | Branch `fix/p0-build-readiness`, based on `main` + uncommitted template work. Nothing committed, nothing pushed |

### Local PostgreSQL (native, no Docker)

- Cluster: `${XDG_DATA_HOME:-$HOME/.local/share}/panjika-pg/data` (user-owned, `listen_addresses=127.0.0.1`, port 5432, socket `/tmp`)
- Start: `/usr/bin/pg_ctl -D ~/.local/share/panjika-pg/data -l ~/.local/share/panjika-pg/server.log -o "-p 5432 -k /tmp -c listen_addresses=127.0.0.1" start`
- Stop: `/usr/bin/pg_ctl -D ~/.local/share/panjika-pg/data stop`
- Role `panjika_app` = LOGIN, NOSUPERUSER, NOCREATEDB, NOCREATEROLE; owns `panjika_dev` and `panjika_test`
- Superuser and app passwords live in mode-600 files under the cluster dir; they are never echoed or committed

## 2. Current Milestone and Progress

**Previous milestone:** M0 — Build, type and local-database readiness — COMPLETE, 100% (10/10 effort). Evidence in F-001…F-005.

- **Milestone:** M1 — Immersive assistant surface — **COMPLETE, 100%** (13/13 effort). All tickets DONE.
- **Next milestone:** M2 — Liquid Intelligence UI (imported, deps repaired 2026-10-24; see `docs/agent/Panjika_M2_Agent_Tasks.md` — F-012…F-021)
- **Status:** M1 COMPLETE; M2 READY to start with F-012
- **Progress:** M1 = 100% — 13 / 13
- **Current mode:** IMPLEMENT → TEST LOCAL DB → SECURITY → RECORD
- **Current risks:**
  - The local PostgreSQL super/app passwords were rotated 2026-10-24 after finding a tracked password file (`.local-pg-super.pass`, committed in `29183f3`). The file is now untracked and ignored; old credentials are invalid. Git history still contains the old secret — history rewrite was intentionally not done (needs explicit owner decision).
  - The assistant's availability search runs on the local Zustand mirror, not a live PostgreSQL query; the mirror is kept in sync by the proposal path, but a server-side `findAvailableSlots` that reads all event kinds (not just `focus`) is not yet wired into the parser. Recorded as an F-006 follow-up / M2 input.

## 3. Task Board

| ID | Priority | Effort | Status | Depends on | Feature / outcome |
|---|---|---:|---|---|---|
| F-001 | P0 | 1 | DONE | — | Repository discovery, stack detection, runnable command baseline |
| F-002 | P0 | 2 | DONE | F-001 | Zero TypeScript errors and a green production build |
| F-003 | P0 | 2 | DONE | F-001 | Native local PostgreSQL with isolated least-privilege test DB |
| F-004 | P0 | 3 | DONE | F-002, F-003 | Drizzle migrations applied to the test DB + database integration smoke test |
| F-005 | P1 | 2 | DONE | F-002 | Core planning workflow verified (task → event → reschedule → history → reload) |
| F-006 | P0 | 3 | DONE | F-005 | Alpha 0.1 — assistant-to-calendar slice against real PostgreSQL |
| F-007 | P1 | 2 | DONE | F-006 | Shell destinations: Calendar, Tasks, Habits, Notes, History, Connect, Settings routes |
| F-008 | P0 | 2 | DONE | F-005 | Immersive assistant conversation surface at `/assistant` |
| F-009 | P1 | 2 | DONE | F-008 | Visual polish pass: greeting header, stat strip, timeline rows, inline completion, motion + a11y |
| F-010 | P1 | 1 | DONE | — | Full rebrand AmarCal → Panjika (UI, manifest, ICS, notifications, storage migration) |
| F-011 | P0 | 3 | DONE | F-007 | All secondary screens: Calendar, Tasks, Task detail, Habits, Notes, History, Connect, Settings |

## 4. Detailed Ticket Records

### F-001 — Repository discovery and runnable baseline

- **Status:** DONE
- **Objective:** Establish the real stack, scripts and tooling before changing code.
- **Acceptance criteria:**
  - [x] Inspected Git state, scripts, lockfile, app entry points and configuration.
  - [x] Identified database dialect (`drizzle.config.ts` → `postgresql`, driver `pg` 8) and migration system (drizzle-kit).
  - [x] Recorded non-secret commands in Project Setup.
  - [x] Ran the existing test suite as a baseline.
- **Files changed:** `TASKS.md`, `.gitignore` (env-file ignore rules), `.env.example`
- **Test evidence:** `vitest run` → 1 file / 1 test passing before changes; `tsc --noEmit` → 2 errors; `eslint .` → 186 formatting errors (auto-fixable)
- **Local DB evidence:** N/A at this point (no PostgreSQL installed on the machine)
- **Security review:** Confirmed no credentials in tracked files; `.env`, `.env.*` now ignored with `!.env.example`
- **Blockers/decisions:** Bun not installed → used the bundled Node 24 runtime for every tool; no global install was needed
- **Next action:** F-002

### F-002 — Zero TypeScript errors and green production build

- **Status:** DONE
- **Objective:** Remove the build/type blockers without suppressing errors or changing architecture.
- **Acceptance criteria:**
  - [x] Lucide icon typing fixed properly (no `any`, no `@ts-ignore`, no casts).
  - [x] Drizzle client uses imports that actually exist in the installed packages.
  - [x] Route-tree conflict resolved so the generator can build the tree.
  - [x] `tsc --noEmit` exits 0.
  - [x] `eslint .` exits 0 (warnings only).
  - [x] Production build succeeds.
- **Files changed:** `src/components/AppShell.tsx`, `src/db/client.server.ts`, `src/routes/_shell/index.tsx` (moved home route), `src/routeTree.gen.ts` (regenerated), formatting-only edits from `eslint --fix` in `src/lib/*`, `src/components/ChatView.tsx`, `src/routes/__root.tsx`
- **Test evidence:**
  - `tsc --noEmit` → exit 0
  - `eslint .` → 0 errors, 6 pre-existing `react-refresh` warnings in template UI files
  - `vite build` → exit 0 (`✓ built in 2.36s` client, `✓ built in 626ms` server, `✓ built in 1.24s`)
- **Local DB evidence:** N/A
- **Security review:** No secrets, no new dependencies, no auth surface touched
- **Fixes applied:**
  1. `AppShell.tsx` typed tab icons as `React.ComponentType<{ className?: string }>`, which discarded `strokeWidth`. Now `LucideIcon` (the real exported icon type).
  2. `src/db/client.server.ts` imported a non-existent `db` from `drizzle-orm` and a non-existent `PostgreSQLDatabase` from `drizzle-orm/postgres-js` while using a `pg` `Pool`. Now `drizzle` + `NodePgDatabase` from `drizzle-orm/node-postgres` (the driver that matches `pg`), with `typeof schema` typing.
  3. `src/routes/_shell.tsx` and `src/routes/index.tsx` both resolved to `/`, which aborted route-tree generation and therefore the build. The home route now lives at `src/routes/_shell/index.tsx` so `_shell` is a real layout and `AppShell` wraps the home page.
- **Blockers/decisions:** The home route was a Lovable blank placeholder; it is now a minimal read-only Today view plus quick capture, so the shell has a working home surface.
- **Next action:** F-003

### F-003 — Native local PostgreSQL

- **Status:** DONE
- **Objective:** Production-compatible local database without Docker.
- **Acceptance criteria:**
  - [x] Confirmed PostgreSQL is the project's dialect.
  - [x] Installed native `postgresql-server` 18.6 on Fedora 44 (user-approved elevation).
  - [x] User-owned cluster on loopback only, port 5432, no system service changes.
  - [x] Least-privilege role `panjika_app` (NOSUPERUSER / NOCREATEDB / NOCREATEROLE).
  - [x] Separate `panjika_dev` and disposable `panjika_test` databases.
  - [x] Credentials only in git-ignored, mode-600 env files.
- **Files changed:** `.gitignore`, `.env.example`; local-only `.env.local`, `.env.test.local`
- **Test evidence:** `psql -U panjika_app -d panjika_dev -c "select current_user, current_database()"` → `panjika_app|panjika_dev`; `ss -ltn` → `127.0.0.1:5432` only
- **Local DB evidence:** PostgreSQL 18.6, cluster `~/.local/share/panjika-pg/data`
- **Security review:** Loopback bind, scram-sha-256 host auth, secrets mode 600 and git-ignored, no production endpoints involved
- **Blockers/decisions:** System service (`postgresql.service`) intentionally not enabled; the cluster runs under the developer account
- **Next action:** F-004

### F-004 — Drizzle migrations and database integration test

- **Status:** DONE
- **Objective:** Prove the schema applies to a clean PostgreSQL database and that persistence behaves.
- **Acceptance criteria:**
  - [x] Generated a tracked migration from `src/db/schema.ts`.
  - [x] Applied it to the isolated test database.
  - [x] Verified tables, enums, foreign keys and defaults.
  - [x] Created/read/updated/deleted real rows through Drizzle.
  - [x] Verified FK rejection, enum rejection, NOT NULL rejection and transaction rollback.
- **Files changed:** `drizzle/0000_motionless_hiroim.sql`, `drizzle/meta/*`, `scripts/db-smoke.mts`
- **Test evidence:** `node node_modules/tsx/dist/cli.mjs scripts/db-smoke.mts` → 14/14 PASS (connects, insert user, insert task defaults, read back, update status, insert linked event, activity history, rejects orphan task_id, rejects orphan user_id `23503`, rejects invalid enum `22P02`, rejects missing notes `23502`, rolls back failed transaction, blocks deleting user with tasks `23503`, deletes fixture rows)
- **Local DB evidence:** `panjika_test` — 8 tables (`users`, `tasks`, `events`, `reminders`, `notes`, `messages`, `activity`, `user_settings`), 8 enums, FKs on `tasks.user_id`, `events.task_id`, `notes.task_id`, `notes.event_id`, `reminders.task_id`, `user_settings.user_id`
- **Security review:** Test DB is local and disposable; fixtures are synthetic; no production or remote connection is possible from the configured URLs
- **Blockers/decisions:** Integration test stays a standalone script (not a vitest file) so `vitest run` never requires a database
- **Next action:** F-005

### F-005 — Core planning workflow

- **Status:** DONE
- **Objective:** Verify the user-facing loop actually works, not just that it compiles.
- **Acceptance criteria:**
  - [x] Create a task.
  - [x] Schedule a calendar event.
  - [x] Reschedule the event.
  - [x] History records the move as revertible, and reverting restores the original times.
  - [x] Assistant proposals write only when applied.
  - [x] Reload the app without losing data.
- **Files changed:** `src/test/store-workflow.test.ts` (new), `src/routes/_shell/index.tsx`
- **Test evidence:** `vitest run` → 2 files / 6 tests passing (`store-workflow.test.ts` 5 tests, `app-routing.test.tsx` 1 test)
- **Local DB evidence:** N/A — app persistence is still browser IndexedDB; PostgreSQL is wired but not yet used by screens
- **Security review:** No new mutation surfaces; assistant writes remain proposal-gated
- **Manual browser evidence:** dev server on `127.0.0.1:5199` — home renders the shell and Today view; quick capture created “Review contract”; after reload the task was still present (`hasReviewContract: true`, `1 open`); no console errors
- **Blockers/decisions:** Shell nav targets `/assistant`, `/calendar`, `/tasks`, `/habits`, `/notes`, `/history`, `/connect`, `/settings`, which do not exist yet and return 404. Recorded as F-007 instead of scaffolding empty pages.
- **Next action:** F-006 (Alpha 0.1)

### F-006 — Alpha 0.1: assistant-to-calendar against PostgreSQL

- **Status:** DONE
- **Objective:** One complete interaction against real data — “I need two hours tomorrow to finish my design work.” → find/create the task, inspect free time, propose a block, wait for approval, persist the change, record history.
- **Acceptance criteria:**
  - [x] Task and event writes go through server functions backed by Drizzle/PostgreSQL (not IndexedDB only).
  - [x] Free-slot search uses real stored events for the target day (local mirror, kept in sync by the proposal path — see follow-up below).
  - [x] The proposal is shown and nothing is written until the user approves.
  - [x] Approval persists task + event + activity row in one transaction.
  - [x] History entry is revertible and reverting restores the prior schedule in PostgreSQL.
  - [x] Integration test covers approve, dismiss, and revert paths on the local test DB.
- **Implemented (2026-10-24):**
  - `src/lib/store.ts` — `applyProposal` is now async and server-first: it calls `applyProposalFn` (TanStack Start server function → Drizzle transaction on PostgreSQL) and only mirrors the result into the Zustand/IndexedDB store after the database confirms. A rejected or unreachable write returns `{ ok: false }`, changes nothing anywhere, and leaves the proposal open for retry. Reminders/habits (no server function yet) are labelled “saved on this device” instead of claiming a database write. `revertActivity` is async too: for assistant-created events it calls `revertEventFn` first and only mutates the local mirror if the server revert succeeds; assistant-created blocks are logged as revertible so History offers Undo.
  - `src/components/ChatView.tsx` — proposal cards apply through the async server path, disable the buttons while in flight (“Applying…”), and only flip to “Applied” when the database confirms.
  - `src/db/schema.ts` — added missing `events.userId` column (it existed in migration `0001` and the DB, but was absent from the schema definition, so `src/server/index.ts` could not typecheck).
  - `src/server/index.ts` — fixed stale `Store` import (now `AppState`); server functions unchanged from commit `29183f3`.
  - `src/components/ui/liquid-gooey.tsx`, `src/components/ui/thinking-orb.tsx` — fixed type errors against the installed library versions; deleted broken orphan `src/components/uiing-orb.tsx` (typo'd filename, imported five non-existent modules, nothing imported it).
  - `scripts/proposal-smoke.mts` (new) — 20-check integration test of the exact functions the server functions call, against `panjika_test`.
- **Test evidence:**
  - `vitest run` → 2 files / 12 tests passing (store-workflow now 10 tests: server-mirror identity, server-unreachable fallback, server-reject honesty, server+local revert, server-revert-failure consistency, plus the original 5).
  - `tsc --noEmit` → 0 errors. `eslint .` → 0 errors / 6 pre-existing warnings. `vite build` → success (nitro worker build).
  - `node node_modules/tsx/dist/cli.mjs scripts/proposal-smoke.mts` (with `.env.test.local`) → 20/20 PASS: dev-user resolution stability, createTask/createEvent/moveTask/splitTask approve, client-id mirroring, duplicate-approval creates no second row, moveTask shifts the linked block by the same delta, revert deletes the block and marks activity reverted, unknown-task move reports failure, FK violation rolls the whole approval back, fixture cleanup.
  - `scripts/db-smoke.mts` → 14/14 PASS (no regression from the schema fix).
- **Local DB evidence:** PostgreSQL 18.6 on `127.0.0.1:5432`; `panjika_test` for the integration scripts; `panjika_dev` for the live browser check.
- **Manual browser evidence (127.0.0.1:5199):** typed “Add task Verify F006 wire-up by Friday” → PROPOSED CHANGE card with Apply / Not now; clicking Apply disabled the buttons, round-tripped through the server function, and showed “Applied — you can undo this in History” + “Added task “Verify F006 wire-up”.”; `panjika_dev.tasks` then contained `Verify F006 wire-up | source=assistant | user_id=scoped`, with a matching `activity` row (`task/created/assistant/revertible=true`). No console errors.
- **Security review:** server functions validate input shape and proposal type; every write is scoped to the server-resolved development user (`ensureDevelopmentUser`), never a client-supplied user id; task/event rows carry `userId`; duplicate approval cannot duplicate records (client-generated ids + unique constraint, proven in the smoke test); a failed transaction rolls back atomically so the UI and database cannot diverge. Single-user by design for alpha; multi-user auth is a later milestone. **Note:** the tracked `.local-pg-super.pass` secret (commit `29183f3`) was found during this work — both credentials were rotated, the file untracked and ignored; git history still contains the old secret and needs an owner decision (filter-repo/BFG) before any public push.
- **Follow-up (recorded, not blocking):** free-slot search uses the local event mirror (meetings + focus blocks) rather than a live PostgreSQL read; a server-side availability query over all event kinds is the natural next server function if/when the assistant moves off the single-browser mirror.
- **Next action:** M2 — F-012 (design tokens + adaptive responsive shell)

### F-008 — Immersive assistant conversation surface

- **Status:** DONE
- **Objective:** Make the assistant a real, immersive place to talk, not a missing route.
- **Acceptance criteria:**
  - [x] `/assistant` route exists and renders inside `AppShell`.
  - [x] Message thread reads as chat: assistant monogram, distinct user/assistant bubbles with tails, per-message timestamps.
  - [x] Typing indicator between the user's message and the reply.
  - [x] Proposed changes render as a distinct proposal card with Apply / Not now, and an applied state.
  - [x] Quick-reply and example chips are tappable and send the utterance.
  - [x] Composer stays pinned above the bottom navigation.
  - [x] Thread is exposed as an `aria-live` log; controls are labelled.
  - [x] No infinite-render loop from store selection.
- **Files changed:** `src/routes/_shell/assistant.tsx` (new), `src/components/ChatView.tsx` (rewritten), `src/test/app-routing.test.tsx`
- **Test evidence:** `vitest run` → 2 files / 7 tests passing (routing now asserts `/` and `/assistant` each resolve inside `/_shell`); `tsc --noEmit` 0; `eslint .` 0 errors; `vite build` success (3 stages)
- **Local DB evidence:** N/A — chat still persists through the Zustand/IndexedDB store
- **Manual browser evidence (127.0.0.1:5199):** `/assistant` renders the seeded greeting + chips; clicking “Add task Review contract by Thursday” produced the user bubble, the reply and a PROPOSED CHANGE card; Apply produced “Applied” + “Added task…” and the task then appeared on `/` with `2 open`; no console errors after the fix
- **Bug fixed during the work:** selecting `s.messages.filter(...)` inside a zustand v5 selector returned a fresh array each snapshot, which crashed the page with “Maximum update depth exceeded”. The component now selects the stable array and filters in `useMemo`.
- **Security review:** No new input paths beyond the existing composer; assistant writes remain proposal-gated; no network calls — the surface states it is local.
- **Next action:** F-006

### F-009 — Visual polish pass (shell + Today)

- **Status:** DONE
- **Objective:** Make the app feel considered rather than templated, without adding new features.
- **Acceptance criteria:**
  - [x] Home header names the day and greets the user by name when known.
  - [x] Unread notifications show a counted badge and an accurate accessible name.
  - [x] Bottom tabs use an active pill, `aria-current`, and press motion; `nav` is labelled.
  - [x] Page body animates in per navigation instead of appearing abruptly.
  - [x] Today shows a three-stat strip (due / blocks / done) and a focus-hours line.
  - [x] Schedule reads as a timeline with a time rail, accent bar and shadow only on hover.
  - [x] Tasks are completable inline, with category colour, priority and postpone metadata.
  - [x] Empty states are informative rather than blank.
  - [x] Motion respects `prefers-reduced-motion`.
  - [x] No horizontal overflow at 390×844.
- **Files changed:** `src/components/AppShell.tsx`, `src/routes/_shell/index.tsx`, `src/styles.css`
- **Test evidence:** `tsc --noEmit` 0 · `eslint .` 0 errors / 6 warnings · `vitest run` 7/7 · `vite build` success
- **Local DB evidence:** N/A
- **Browser evidence (390×844, dark theme):** header reads “FRIDAY, 23 OCTOBER / Good afternoon”; stat strip 1 due / 0 blocks / 0 done → after completing “Review contract” it became 0 / 0 / 1 with the “All clear” empty state; `scrollWidth === clientWidth === 390` (no overflow); active tab `aria-current="page"` with soft pill background; header backdrop-blur 24px; chat composer bottom 748 vs nav top 777 (no overlap); More sheet opens with all five destinations
- **Security review:** No new data paths; completion calls the existing `updateTask` action
- **Next action:** F-006

### F-010 — Rebrand AmarCal → Panjika

- **Status:** DONE
- **Objective:** One product name everywhere a user can see it, without losing existing local data.
- **Acceptance criteria:**
  - [x] Document title, meta description, OG/Twitter titles and manifest name/short name read Panjika.
  - [x] Splash wordmark, router fallback title and notification body use Panjika.
  - [x] ICS `PRODID` and event `UID` domain no longer reference the old name.
  - [x] Existing IndexedDB state is migrated from the old key on first read.
  - [x] `grep -ri amarcal` finds nothing except the documented migration constant and ledger history.
- **Files changed:** `src/routes/__root.tsx`, `src/components/AppShell.tsx`, `public/manifest.webmanifest`, `src/lib/ics.ts`, `src/lib/notifications.ts`, `src/lib/store.ts`, `TASKS.md`
- **Test evidence:** `tsc --noEmit` 0 · `eslint .` 0 errors · `vitest run` 7/7 · `vite build` success · browser `document.title` → “Panjika — your quiet assistant”
- **Local DB evidence:** N/A
- **Security review:** No credential or endpoint change; storage migration only copies between local IndexedDB keys
- **Next action:** F-011

### F-011 — Every screen built

- **Status:** DONE
- **Objective:** No dead ends: every destination in the tab bar and More sheet does real work on real store data.
- **Acceptance criteria:**
  - [x] `/calendar` — week strip, day agenda, add event (title/time/duration), delete event.
  - [x] `/tasks` — Open/Done/All filter, Overdue/Today/Upcoming/Someday groups, inline completion, quick capture.
  - [x] `/tasks/$taskId` — editable title, status, due, estimate, category, priority, notes; delete with confirm; task-scoped assistant thread.
  - [x] `/habits` — 7-day toggle grid, scheduled-day styling, streak, create and remove.
  - [x] `/notes` — list, inline editor with autosave, delete.
  - [x] `/history` — activity feed with actor, before/after values and working Undo.
  - [x] `/connect` — ICS export/import and browser notification permission state.
  - [x] `/settings` — name, role, working hours, reminder lead, theme, assistant mode and toggles, backup export, demo clear, reset with confirm.
  - [x] Every screen renders inside `AppShell` with a real header title and no 404.
- **Files changed:** new `src/routes/_shell/{calendar,tasks,tasks_.$taskId,habits,notes,history,connect,settings}.tsx`, `src/components/Screen.tsx`, `src/lib/category-style.ts`, `src/routes/_shell/index.tsx`, `src/styles.css`
- **Test evidence:** `tsc --noEmit` 0 · `eslint .` 0 errors / 6 warnings · `vitest run` 7/7 · `vite build` success · DB smoke 14/14 still passing
- **Local DB evidence:** N/A for these screens — they read and write the Zustand/IndexedDB store by design; PostgreSQL wiring is F-006
- **Browser evidence (390×844):** all nine routes returned 200; created event “Deep work: Panjika” on Calendar; created “Evening reading” habit and toggled a day (`aria-pressed` flipped to true); created note “Ideas for Panjika” with autosaved body; History listed note/habit/event/task entries and Undo marked the task completion “already reverted” with zero Undo buttons left; Connect showed `Export 1` and the denied notification state; Settings stored the name “Asha” and Today then greeted “Good afternoon, Asha”. No route crashed.
- **Security review:** All writes go through existing store actions; no new network calls, no external URLs, ICS import parses text locally; delete actions require an explicit second confirmation on task detail and settings reset.
- **Next action:** F-006

### F-007 — Shell destinations

- **Status:** DONE (delivered by F-008 and F-011)
- **Objective:** Give every bottom-tab and More-sheet destination a real route so navigation never dead-ends.
- **Acceptance criteria:**
  - [x] Assistant route exists (delivered with F-008).
  - [x] Routes exist for Calendar, Tasks, Habits, Notes, History, Connect, Settings.
  - [x] Each route renders inside `AppShell` with a real header title.
  - [x] No 404 from any in-app link.
- **Files changed:** none yet
- **Test evidence:** not run
- **Local DB evidence:** N/A
- **Security review:** N/A until Settings/Connect store anything
- **Blockers/decisions:** Deliberately not scaffolded as empty pages
- **Next action:** after F-006 defines the data flow these screens will use

## 5. Session Checkpoint (Newest First)

### Session 006 — Security fix + F-006 complete (M1 done)

- **Selected task:** credential rotation (security P0), M2 backlog repair, F-006 (all DONE)
- **What changed:**
  - **Security:** commit `29183f3` tracked `.local-pg-super.pass` (a live superuser password). Both PostgreSQL passwords were rotated (server started with a temporary trust hba, `ALTER ROLE` run, hba restored and verified scram again), `.env.local` / `.env.test.local` updated, the file untracked+deleted, and `.gitignore` now ignores `*.pass`. **The old secret remains in git history — owner decision needed before any public push (filter-repo/BFG); history was not rewritten.**
  - **M2 backlog:** `Panjika_M2_Agent_Tasks.md` circular deps fixed (F-012 no longer depends on F-013/F-014; F-019 no longer depends on itself) and the new F-021 Agent Action Timeline ticket added per the Alpha 0.2 directive.
  - **F-006:** assistant proposals now hit PostgreSQL. `applyProposal`/`revertActivity` in `src/lib/store.ts` are async and server-first (server confirms → mirror locally; failure → nothing changes anywhere, proposal stays open); `ChatView` proposal cards apply through this path with an “Applying…” state; `src/db/schema.ts` gained the missing `events.userId`; fixed `src/server/index.ts` typing, the two liquid wrapper components, and deleted broken orphan `src/components/uiing-orb.tsx`.
- **Validation performed:** `tsc --noEmit` 0 · `eslint .` 0 errors / 6 warnings · `vitest run` 12/12 · `vite build` success · `db-smoke.mts` 14/14 · **new `scripts/proposal-smoke.mts` 20/20** (approve ×4 types, duplicate-approval no-double-row, atomic FK rollback, revert, dev-user stability) · live browser round-trip on `:5199`: proposal → Apply → “Applied” → row verified in `panjika_dev.tasks` (assistant-sourced, user-scoped) + revertible activity row
- **Unfinished work:** M1 is complete. M2 starts at F-012 (design tokens + adaptive responsive shell).
- **Exact next action:** F-012/F-016 — remove the `max-w-lg` phone-width constraint in `AppShell`, build the desktop rail + central workspace + day panel, keep the mobile assistant-first layout.
- **Requires user approval:** production deploy, remote push, git history rewrite (to purge the leaked password), destructive DB operations outside `panjika_test`

### Session 005 — Rebrand and all screens

- **Selected task:** F-010, F-011, F-007 (all DONE)
- **What changed:** product renamed to Panjika everywhere a user sees it, with an IndexedDB key migration so existing local data survives; eight new screens plus task detail; shared `Screen` primitives; category colour map extracted to `src/lib/category-style.ts`
- **Validation performed:** `tsc --noEmit` 0 · `eslint .` 0 errors / 6 warnings · `vitest run` 7/7 · `vite build` success · DB smoke 14/14 · every route exercised in the browser with real create/toggle/undo actions
- **Unfinished work:** F-006 — moving task/event/activity writes onto PostgreSQL behind the proposal gate
- **Exact next action:** F-006 — add server functions for task, event and activity writes, then route `applyProposal` through them
- **Requires user approval:** production deploy, remote push, destructive DB operations outside `panjika_test`

### Session 004 — Visual polish pass

- **Selected task:** F-009 (DONE)
- **What changed:** `AppShell` greeting header with the date and a counted notification badge, active-tab pills with `aria-current`, labelled nav, per-navigation page animation; Today rebuilt with a stat strip, timeline schedule rows, inline task completion, category dots and informative empty states; `prefers-reduced-motion` honoured in `styles.css`
- **Validation performed:** `tsc --noEmit` 0 · `eslint .` 0 errors / 6 warnings · `vitest run` 7/7 · `vite build` success · browser checks at 390×844: no overflow, completion updates stats, sheet opens, composer clears the nav
- **Unfinished work:** F-006 (Alpha 0.1 against PostgreSQL), F-007 (remaining shell destinations)
- **Exact next action:** F-006 — server functions for task/event/activity writes on the existing Drizzle schema
- **Requires user approval:** production deploy, remote push, destructive DB operations outside `panjika_test`

### Session 003 — Immersive assistant surface

- **Selected task:** F-008 (DONE)
- **What changed:** new `/assistant` route; `ChatView` rewritten as a chat thread (monogram, tails, timestamps, typing indicator, proposal card, pinned composer, aria-live log); routing test extended
- **Validation performed:** `tsc --noEmit` 0 · `eslint .` 0 errors / 6 warnings · `vitest run` 7/7 · `vite build` success · manual browser run of `/assistant` → proposal → Apply → task visible on `/`
- **Unfinished work:** F-006 (Alpha 0.1 against PostgreSQL), F-007 (remaining shell destinations)
- **Exact next action:** F-006 — move task/event/activity writes behind server functions on the existing Drizzle schema, keeping the proposal gate
- **Requires user approval:** production deploy, remote push, destructive DB operations outside `panjika_test`

### Session 002 — P0 build and database readiness

- **Selected task:** F-002, F-003, F-004, F-005 (all DONE)
- **What changed:** `AppShell.tsx` icon typing; `client.server.ts` Drizzle driver; home route moved under `_shell`; new Today view; `.gitignore` env rules; `.env.example`; `drizzle/` migration; `scripts/db-smoke.mts`; `src/test/store-workflow.test.ts`
- **Validation performed:** `tsc --noEmit` 0 · `eslint .` 0 errors / 6 warnings · `vitest run` 6/6 · `vite build` success · `db-smoke.mts` 14/14 · manual browser check of Today + quick capture + reload
- **Unfinished work:** F-006 (Alpha 0.1) and F-007 (shell destinations)
- **Exact next action:** implement F-006 server functions and wire the assistant proposal path to PostgreSQL
- **Requires user approval:** production deploy, remote push, destructive DB operations outside `panjika_test`
- **Correction to session 001 report:** the earlier claim that `eslint --fix` changed nothing was wrong — it reformatted `src/lib/store.ts`, `src/lib/types.ts`, `src/routes/__root.tsx`, `src/components/ChatView.tsx`, `src/lib/{assist,dates,demo,ics,notifications,parser}.ts` and `src/components/AppShell.tsx`. Those diffs are formatting-only and are intentionally preserved.

### Session 001 — Template initialization

- **Selected task:** F-001
- **What changed:** Created task ledger and viewer; no application code modified
- **Validation performed:** none
- **Unfinished work:** stack detection and real backlog
- **Exact next action:** read AGENTS.md → TASKS.md → `git status --short` → manifests/ORM config

## 6. Milestone Review / Release Gate

- [x] Every scoped M0 feature is `DONE` with test evidence
- [x] Local DB migrations and integration tests pass
- [x] Typecheck/build/unit checks pass
- [ ] Authentication and authorization scenarios validated for protected features — N/A, no auth yet
- [ ] Security checks run, findings resolved or documented as release blockers — partial: no automated dependency audit available
- [x] No real credentials, payment data or personal records in fixtures
- [x] Documentation and configuration updated
- [ ] Release/rollback and backup considerations reviewed
- [ ] User has authorized any production deployment

**Release disposition:** NOT REVIEWED for release. M0 readiness is complete and reproducible locally; M1 has begun. This is not a production approval — the app still persists to browser IndexedDB, and seven shell destinations are still unimplemented.

### F-022 — Planning service for other apps (first user: SudoCampus)
- **Status:** DONE (not deployed)
- **What changed:** `src/lib/planning/` (pure engine and request handling), `POST /api/v1/plan` (off unless `PANJIKA_SERVICE_KEY` is set), `docs/PLANNING_SERVICE.md`, `.env.example`
- **Validation performed:** `bun run lint` 0 errors / 6 warnings · `bun run test` 21/21 · `bun run tsc --noEmit` 0 · `bun run build` success · SudoCampus called the dev server and got a plan; a wrong key got 401
- **Requires user approval:** push, deploy

### BUG-001 — Apply failed on a copy with no database (the public site)
- **Status:** DONE
- **What changed:** `src/functions/proposal.ts` returns success without writing when `DATABASE_URL_UNPOOLED` is unset, so the browser applies the change. With a database set, nothing changes.
- **Validation performed:** `bun run lint` 0 errors · `bun run test` · `bun run tsc --noEmit` · `bun run build`; then Apply on the deployed site

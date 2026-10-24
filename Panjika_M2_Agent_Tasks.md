# Panjika — M2 Agent Task Backlog

## Milestone: M2 — Liquid Intelligence UI

| ID | Priority | Effort | Status | Depends on | Feature / outcome |
|---|---|---:|---|---|---|
| F-012 | P0 | 3 | BACKLOG | F-006 | Design tokens, motion foundation, adaptive layout shell (desktop rail + mobile assistant-first) |
| F-013 | P0 | 3 | BACKLOG | F-012 | Gooey assistant launcher — Panjika Pearl |
| F-014 | P0 | 3 | BACKLOG | F-012 | Thinking Orbs and real assistant states |
| F-015 | P1 | 2 | BACKLOG | F-013, F-014 | Fluid confirmation cards with Border Beam |
| F-016 | P1 | 2 | BACKLOG | F-012 | Fluid navigation, drawers and transitions |
| F-017 | P1 | 2 | BACKLOG | F-013, F-016 | Today — Living Day visual redesign |
| F-018 | P1 | 2 | BACKLOG | F-012, F-013 | Calendar and task interaction polish |
| F-019 | P0 | 2 | BACKLOG | F-012, F-013, F-014 | Motion preferences, accessibility and performance |
| F-020 | P0 | 2 | BACKLOG | F-012, F-013, F-014, F-015, F-016, F-017, F-018, F-019 | Cross-device visual QA and regression testing |
| F-021 | P1 | 2 | BACKLOG | F-006, F-014 | Agent Action Timeline — visible, real planning/execution progress and operation results |

Optional later tasks (not part of the initial milestone):
- Liquid Metal FX
- Image FX
- AI-personalized layouts

Dependency repair (2026-10-24):
- F-012 previously depended on F-013 and F-014 while those depended on F-012 (circular). F-012 is the foundation and now depends only on F-006; F-013/F-014 depend on F-012.
- F-019 depended on itself. It now depends on F-012, F-013, F-014 (it governs their motion/accessibility).
- Added F-021 (Agent Action Timeline) per the Alpha 0.2 directive.

Current state:
- M2 is imported but not started; F-006 is the active priority.
- Local PostgreSQL is running and reachable by role `panjika_app` on `127.0.0.1:5432` (credentials rotated 2026-10-24 after a tracked password file was found in commit 29183f3).
- The existing `panjika_test` database is present and contains the 8 public tables from the tracked migrations (`users`, `tasks`, `events`, `reminders`, `notes`, `messages`, `activity`, `user_settings`).
- `scripts/db-smoke.mts` runs with the bundled Node runtime via tsx; that is the verification gate for F-006.

This file is a reference copy of the M2 backlog. The live tracker is `TASKS.md`.

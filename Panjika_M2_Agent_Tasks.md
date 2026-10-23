# Panjika — M2 Agent Task Backlog

## Milestone: M2 — Liquid Intelligence UI

| ID | Priority | Effort | Status | Depends on | Feature / outcome |
|---|---|---:|---|---|---|
| F-012 | P0 | 3 | BACKLOG | F-013, F-014 | Design tokens, motion foundation and library compatibility |
| F-013 | P0 | 3 | BACKLOG | F-012 | Gooey assistant launcher — Panjika Pearl |
| F-014 | P0 | 3 | BACKLOG | F-012 | Thinking Orbs and real assistant states |
| F-015 | P1 | 2 | BACKLOG | F-013, F-014 | Fluid confirmation cards with Border Beam |
| F-016 | P1 | 2 | BACKLOG | F-012 | Fluid navigation, drawers and transitions |
| F-017 | P1 | 2 | BACKLOG | F-013 | Today — Living Day visual redesign |
| F-018 | P1 | 2 | BACKLOG | F-012, F-013 | Calendar and task interaction polish |
| F-019 | P0 | 2 | BACKLOG | F-012, F-019 | Motion preferences, accessibility and performance |
| F-020 | P0 | 2 | BACKLOG | F-012, F-013, F-014, F-015, F-016, F-017, F-018, F-019 | Cross-device visual QA and regression testing |

Optional later tasks (not part of the initial milestone):
- Liquid Metal FX
- Image FX
- AI-personalized layouts

Current state:
- M2 is imported but not started.
- F-006 is the current active priority and is no longer blocked on DB access.
- Local PostgreSQL is running and reachable by role `panjika_app` on `127.0.0.1:5432`.
- The existing `panjika_test` database is present and contains the 8 public tables from the tracked migration (`users`, `tasks`, `events`, `reminders`, `notes`, `messages`, `activity`, `user_settings`).
- `scripts/db-smoke.mts` still needs a working Node runtime to run here; that is the next verification gate for F-006.

This file is a reference copy of the M2 backlog. The live tracker is `TASKS.md`.

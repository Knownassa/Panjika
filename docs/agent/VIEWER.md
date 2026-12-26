# Taskflow — Local TASKS.md Viewer

In this repository the viewer sits in `docs/agent/`: open it and pick `TASKS.md` from the repository root.

The viewer is one HTML file (`task-viewer.html`) with embedded styling and JavaScript. **No npm install, Docker, remote API, database, login, build step or AI tokens are needed.**

## Quick start (recommended, auto refresh)

Copy `task-viewer.html` next to `TASKS.md` in any application repository. From that directory run:

```bash
python3 -m http.server 8765 --bind 127.0.0.1
```

Open <http://127.0.0.1:8765/task-viewer.html>. It automatically reads `TASKS.md` and checks for changes every 10 seconds while the tab is visible. It will also try `task.md`, `TASK.md`, or `tasks.md` as a filename fallback.

Keep the server command running while viewing; Ctrl+C stops it. Binding to `127.0.0.1` prevents exposing your project files to your local network.

## No-server mode

Double-click `task-viewer.html` to open it directly in a browser. A **bundled template preview** appears so you can inspect the UI immediately. Click **Open TASKS.md** and select your actual file, or drag your Markdown into the page.

On supported Chromium browsers, the picker saves a local file handle (not file contents) and the viewer can refresh that file with granted permission. Other browsers may require selecting the Markdown again after an update. The browser's security model prevents arbitrary reading of local files just because an HTML document exists in the same folder.

## What you can do

- **Overview:** project health, verified-task completion ring and progress bar, weighted effort if all tickets are estimated, milestone and release gate readiness, active/upcoming tasks.
- **All tasks:** searchable/filterable task list (ID, title, details, status and priority).
- **Board:** columns for Backlog, Ready, In progress, QA/Review, Blocked and Done.
- **Task drawer:** click task to see description, acceptance checkboxes, effort, dependencies, changed files, tests, local DB evidence, security review, blockers and next action.
- **Project notes:** configuration, local DB commands, latest session checkpoint and release gate checklist.
- **Keyboard:** `/` focuses search; Escape closes task details. Drag-and-drop a Markdown file anywhere to load it.
- **Reload:** refresh button, automatic HTTP polling, or file-handle polling where supported.

## Important rules

- This is a **read-only viewer**, never a second source of truth. Your coding agent must update `TASKS.md` itself.
- Task completion ring is **percentage of tickets marked DONE**, and is explicitly labeled. Weighted completion is separate and is only calculated when **every in-scope task has a positive numeric effort**; it is not a substitute for verified release readiness.
- Acceptance checklist percentages are separate from task completion: partial checklist ticks do not count as a completed feature.
- The provided `TASKS.md` is a planning template; its default project is initially UNSET and will display as a generic project overview until an agent fills it in.
- Source files remain local; the page doesn't send task data to outside services.
- Live data sync requires the HTML and Markdown to be served by the **same local HTTP server** or opened through browser file permissions. It does not run an autonomous task agent.

## Expected Markdown structure

The viewer reads the existing Serial AI Builder `TASKS.md` sections:

```md
## 1. Project Setup
| Field | Value |
|---|---|
| Project | My product |

## 2. Current Milestone and Progress
- **Milestone:** M1 — Core features

## 3. Task Board
| ID | Priority | Effort | Status | Depends on | Feature / outcome |
|---|---|---:|---|---|---|
| F-001 | P0 | 2 | DONE | — | User authentication |

## 4. Detailed Ticket Records
### F-001 — User authentication
- **Status:** DONE
- **Objective:** Login with secure sessions
- **Acceptance criteria:**
  - [x] Valid login succeeds
  - [x] Invalid login fails
- **Test evidence:** 12 unit tests passed
- **Local DB evidence:** PostgreSQL integration test passed
- **Security review:** Session authorization verified
- **Next action:** Start F-002
```

The task board, detailed tickets and their IDs must stay consistent. Markdown contents are inserted as escaped text, not executable HTML.

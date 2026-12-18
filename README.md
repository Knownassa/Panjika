# Serial AI Builder — Single Agent / One Task Ledger

Portable local-first development workflow for **Freebuff**, **OpenCode**, **Codex**, and other coding assistants. Instead of separate AI teams or a hosted orchestration platform, the same agent performs planning → design → coding → debugging → testing → security → documentation **in sequence**.

## Files

```text
my-project/
├── AGENTS.md                              # Persistent rules for the coding agent
├── TASKS.md                               # The ONLY task list, project progress and resume checkpoint
├── task-viewer.html                       # Standalone browser dashboard (read-only)
├── VIEWER.md                              # Dashboard instructions
└── .agents/
    └── skills/
        └── serial-feature-builder/
            └── SKILL.md                   # Reusable discoverable skill
```

Copy all three files/paths into the **root of each app**. Keep your application's other files intact. These Markdown files run nothing on their own: a coding agent must read them and execute the project commands locally.

## Start immediately

In your project directory, open Freebuff, OpenCode, Codex, or another agent, then send:

> Read `AGENTS.md` and `TASKS.md`. Use the `serial-feature-builder` skill if available. Inspect the existing repository, create a specific feature backlog in `TASKS.md`, then implement **one feature at a time**. Test every persistence change using a separate local test database with the same SQL dialect as production. Update `TASKS.md` with real evidence after each feature. Continue with the next unblocked feature without starting parallel agents. Do not push or deploy without my approval.

To resume in a new session:

> Continue from `TASKS.md`. Finish the currently active feature first, perform local tests and security review, update progress, and proceed to the next ready feature.

## How each app discovers it

| Tool | Native approach |
|---|---|
| Codex | Reads root `AGENTS.md`; discovers `.agents/skills/serial-feature-builder/SKILL.md`. You can ask it explicitly to use the skill. |
| OpenCode | Reads root `AGENTS.md`; discovers compatible `.agents/skills/` definitions. You can reference `serial-feature-builder`. |
| Freebuff | Supports `.agents/skills/<name>/SKILL.md`; also explicitly ask it to read `AGENTS.md` and `TASKS.md`. |
| Other local coding agents | Paste the start prompt and explicitly point it to the two root Markdown files; their automatic discovery varies. |

Official docs: [Codex AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md) · [OpenCode rules](https://docs.opencode.ai/docs/rules/) · [OpenCode skills](https://docs.opencode.ai/docs/skills/) · [Freebuff skills](https://github.com/CodebuffAI/freebuff/blob/main/common/src/templates/initial-agents-dir/skills/README.md)

## Visual task dashboard (zero dependencies)

The bundle now includes **`task-viewer.html`**. It turns your existing `TASKS.md` into a clickable project dashboard with a progress ring, feature list, kanban board, detailed tickets, acceptance checklist progress, local DB evidence, checkpoints and release readiness.

**Recommended local auto-refresh (no package installation):** Place `task-viewer.html` beside `TASKS.md`, open a terminal in that folder and run:

```bash
python3 -m http.server 8765 --bind 127.0.0.1
```

Open `http://127.0.0.1:8765/task-viewer.html` in your browser. The page reads `TASKS.md` automatically and refreshes every 10 seconds while visible. It also recognizes `task.md`/`TASK.md`/`tasks.md` if that is the project's filename.

**Without running a server:** Open the HTML directly and use **Open TASKS.md** or drag a Markdown file into the page. Where supported, Chromium's file picker reconnects via a stored file handle, subject to permission. If that is not supported, select the updated file manually when needed. The bundled file preview is a static example, not live progress.

The dashboard is **read-only**. Agents continue to update `TASKS.md`; the viewer never changes it. See [VIEWER.md](VIEWER.md) for details.

## Local database — recommended approach (no Docker)

| Application uses | Local testing database |
|---|---|
| PostgreSQL / Neon | Native **PostgreSQL**, separate `<app>_test` database |
| SQLite | SQLite local/in-memory test file |
| Other production DB | Same engine/version family locally when possible; don't silently substitute SQLite |

### Fedora: PostgreSQL one-time setup (manual; not performed automatically)

Only if PostgreSQL isn't already available. This installs a local database server on your computer:

```bash
sudo dnf install postgresql postgresql-server
sudo postgresql-setup --initdb
sudo systemctl enable --now postgresql
```

> If a Postgres cluster already exists, **do not reinitialize it**. Check `systemctl status postgresql` first. Fedora's packaged PostgreSQL version depends on Fedora release. Installing server packages requires your permission.

Create an isolated DB and least-privilege role **manually after confirming it is local**, choosing a new strong test-only password (do not share it in chat). Example via `sudo -u postgres psql`:

```sql
CREATE ROLE app_test LOGIN PASSWORD 'REPLACE_WITH_LOCAL_RANDOM_PASSWORD';
CREATE DATABASE app_test OWNER app_test;
```

Do **not** use `postgres` admin credentials for tests. Configure `.env.test.local` or equivalent locally with your project's own driver/ORM; add that file to `.gitignore`. Example (replace password privately):

```text
DATABASE_URL=postgresql://app_test:LOCAL_TEST_PASSWORD@127.0.0.1:5432/app_test
```

Test with the project's migration command against this test DB. Do not run destructive migrations against an unknown database. Use synthetic fixtures, not production exports.

Fedora instructions: [Fedora Developer Portal — PostgreSQL](https://developer.fedoraproject.org/tech/database/postgresql/about.html) · [PostgreSQL official Red Hat-family packages](https://www.postgresql.org/download/linux/redhat/).

### Simple DB-less or SQLite applications

No PostgreSQL installation necessary. The agent should use native SQLite or the project's already configured in-memory DB. Local test database requirements still apply: deterministic fixtures, migrations when applicable, and an isolated test environment.

## Progress calculation

Progress is based on **verified DONE task weights**, not lines of code or the agent's confidence. A milestone with tickets weighted 3, 5, and 2 only counts a ticket after its acceptance checks genuinely pass. `TASKS.md` holds priorities, dependencies, evidence, blockers and next actions.

## Expected behavior

- One feature `IN_PROGRESS`, other features queued.
- Every successful feature includes implementation and test evidence, and DB tests when needed.
- Failed tests generate diagnosis/fixes for the *same* feature, not unrelated new work.
- Status and next exact action always written to `TASKS.md` before stopping.
- Nothing claims production readiness without explicit verification and necessary approval.
- No background work after an agent session ends. The files make the workflow **resumable**, not independently always-on.

## Suggested custom prompt for existing projects

> Inspect this existing app first and do not replace its architecture. Reconcile the real repo with TASKS.md, preserve all my current changes, identify the smallest incomplete feature, and continue in a serial development-test-security loop. The local test database must match production's SQL dialect. Never fake tests or mark a feature done without evidence.


## Contributing and licensing

See [CONTRIBUTING.md](CONTRIBUTING.md) for development guidelines, [SECURITY.md](SECURITY.md) for private vulnerability reports, and [LICENSE](LICENSE) for the MIT license. Third-party materials are described in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

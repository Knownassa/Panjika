# Panjika

Panjika is a quiet, local-first planner for your schedule, tasks, habits and notes. You tell its assistant what you need, it proposes a change, and nothing happens until you say yes.

**Try it:** https://panjika-its-the-sa-creative-agencys-projects.vercel.app

<p>
  <img src="docs/screenshots/today.png" alt="Today: the day's counts, schedule and quick capture" width="250">
  <img src="docs/screenshots/assistant.png" alt="Assistant: proposed changes that were applied" width="250">
  <img src="docs/screenshots/calendar.png" alt="Calendar: the week and today's focus block" width="250">
</p>

## What it does

- See today's priorities, schedule and reminders at a glance.
- Ask the assistant to propose tasks, focus blocks, reminders and habits.
- Organize tasks, calendar events, habits and notes on their own screens.
- Review activity in History and undo supported changes.
- Import and export calendar events as ICS files, and use browser notifications.
- Let another app ask for a study or work plan through the [planning service](docs/PLANNING_SERVICE.md).

## What it is not yet

- **Not an AI model.** The assistant follows fixed rules and understands simple English requests.
- **No accounts or sync.** It is a single-user app. Your plan is saved in your browser; export a backup from Settings.
- **PostgreSQL is optional.** With a database set, approved tasks and focus blocks are also written to it. Without one, everything stays in the browser. Don't share one database-backed copy with other people: there is no sign-in.

## Run locally

You'll need [Bun 1.2.0](https://bun.sh/). PostgreSQL is optional.

```sh
git clone https://github.com/Knownassa/Panjika.git
cd Panjika
bun install --frozen-lockfile
cp .env.example .env.local
```

To also write approved changes to PostgreSQL, edit `.env.local` with credentials for a local PostgreSQL database. Set both `DATABASE_URL_UNPOOLED` and `DATABASE_URL`; `.env.example` shows the expected format. Keep real credentials out of Git. The project workflow notes in [AGENTS.md](AGENTS.md) and [TASKS.md](TASKS.md) describe local database setup and testing.

Start the development server:

```sh
bun run dev
```

## Checks

Run the same checks used by CI:

```sh
bun run lint
bun run test
bun run tsc --noEmit
bun run build
```

## Project stack

TanStack Start, React, TypeScript, Tailwind CSS, Vite, Zustand, Drizzle ORM, and PostgreSQL.

## Development workflow

[AGENTS.md](AGENTS.md) is the operating guide for coding agents and [TASKS.md](TASKS.md) is the task ledger. [docs/agent/VIEWER.md](docs/agent/VIEWER.md) explains the read-only task dashboard. Changes are listed in [CHANGELOG.md](CHANGELOG.md).

## License and notices

See [LICENSE](LICENSE) for the license and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for third-party materials.

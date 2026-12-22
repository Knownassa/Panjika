# Panjika

Panjika is a quiet, local-first personal planner for your schedule, tasks, habits, and notes. Its assistant turns a conversation into a proposed task or focus block; you choose whether to apply it, and can undo supported changes from History.

## What it does

- See today's priorities, schedule, and reminders at a glance.
- Chat with the assistant to propose tasks and focus blocks.
- Organize tasks, calendar events, habits, and notes in dedicated screens.
- Review activity and undo supported changes in History.
- Import and export calendar events as ICS files, and manage browser notifications.

Most planning data is stored in your browser. Applying assistant task and event proposals uses PostgreSQL. This project is an early, single-user app and does not yet include account authentication.

## Run locally

You'll need [Bun 1.2.0](https://bun.sh/) and PostgreSQL. PostgreSQL is needed for assistant-approved task and event changes; the rest of the interface can be explored without configuring a database.

```sh
git clone https://github.com/Knownassa/Panjika.git
cd Panjika
bun install --frozen-lockfile
cp .env.example .env.local
```

For PostgreSQL-backed assistant changes, edit `.env.local` with credentials for a local PostgreSQL database. Set both `DATABASE_URL_UNPOOLED` and `DATABASE_URL`; `.env.example` shows the expected format. Keep real credentials out of Git. The project workflow notes in [AGENTS.md](AGENTS.md) and [TASKS.md](TASKS.md) describe local database setup and testing.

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

This repository keeps the Serial AI Builder workflow in its existing project files: [AGENTS.md](AGENTS.md) contains the operating guide, [TASKS.md](TASKS.md) is the task ledger, and [VIEWER.md](VIEWER.md) explains the read-only task dashboard in [task-viewer.html](task-viewer.html).

## License and notices

See [LICENSE](LICENSE) for the license and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for third-party materials.

# Quiet Day Assistant

Build a NEW real, responsive, mobile-first web/PWA app named **AmarCal** (working project title), positioned as a QUIET PERSONAL AI ASSISTANT for work, life, schedule, tasks, reminders and habits. This is an application implementation request, not a marketing landing page or an architecture proposal. Implement a compelling, polished usable MVP.

PRIMARY PRODUCT PRINCIPLE:
"The user manages their life through conversations, and the assistant maintains the plan." Assistant-first, not calendar-first. The assistant understands context, task types, user preferences, connected work tools, previous conversation and schedule history. It gives reminders and proactive help selectively ONLY when the plan is at risk (deadline with insufficient reserved time, conflict, repeated postponement), not repetitive motivational notifications. Realistic heuristics; do not pretend that AI detects emotions or knows the user's actual productivity without data.

DESIGN / UX — VERY IMPORTANT:
- A distinctive 2026-quality polished productivity product, not generic Lovable boilerplate, not a landing page.
- Calm, editorial, premium minimal visual style: warm off-white app canvas (#F7F8F6 approx), dark graphite typography, restrained indigo/blue-violet accent, clean hairline borders, subtle surface elevation, large readable headings, excellent whitespace and information hierarchy, subtle considered motion, rounded cards without excessive gradients. Great dark mode too. Accessible contrast.
- Desktop: compact left navigation rail/sidebar; centered Today content and assistant panel; context sidebar where relevant. Mobile: thumb-friendly bottom navigation (Assistant, Calendar, Tasks, More), chat composer anchored near bottom when in chat, responsive calendar, dialogs that work on small devices. Use consistent icons, skeletons, empty/error/loading states, keyboards and accessible controls.
- Primary sections: Assistant (inbox/chat), Today, Calendar, Tasks (with each task conversation), Habits, Notes, Activity/History, Integrations, Settings. On mobile "More" contains less-common sections.
- The first-run Today/home layout should immediately feel useful; a simple user-selectable widget organization with core cards: Today timeline, priorities, next reminder, habits, assistant's attention-needed suggestions, quick capture. Customizations must be manually controllable; AI layout suggestions are opt-in. No crowded giant dashboard.
- Support first-time setup: choose general role/work type (student, designer, developer, freelancer, professional, personal), usual availability/timezone, assistant behavior (Quiet / Balanced default / Active), notification settings, and preferred routine goals. Skippable. Provide helpful sample demo data ONLY when user explicitly clicks 'Explore demo'; never masquerade sample content as actual synced data.
- Beautiful initial visual content including an assistant inbox with sample conversation in demo mode and realistic task details. Provide meaningful microcopy.

FUNCTIONAL, NON-PLACEHOLDER MVP:
1) Assistant messaging: main chat thread, actual sending/receiving messages persisted locally, message history, helpful inline action cards and quick reply actions. Support plain language like "Remind me tomorrow at 5 to send invoice", "Schedule 90 minutes to work on homepage Friday", "I couldn't finish my design task, move it to tomorrow", "Create a reading habit three evenings a week", "What is on my schedule?". Implement safe simple command recognition and clear previews, and use Lovable's supported integrated AI server functionality IF available. If real generative AI needs a cloud service/auth or key, implement capability behind a clear connection/settings state; never fake an AI response claiming real integration. For ambiguous commands ask for clarification. Always distinguish proposed actions from completed ones. No silent external edits.
2) Calendar: functioning day/week/month/agenda (at minimum good week + month and day detail), create/edit/delete personal events, drag-to-reschedule if feasible, conflict detection, time-block tasks, local timezone handling, repeats if practical, custom start/end times.
3) Tasks: create/update/complete/prioritize tasks, type/work category, due date, manual/estimated duration, status, project/source, attached notes, ability to reserve one or many calendar time blocks. Each task has its OWN dedicated conversation panel/thread with stored contextual messages, related timeline/history, and intelligent contextual suggestions (design, development, study, meeting, errands). AI can propose splitting large tasks and scheduling remaining effort.
4) Reminders: create scheduled reminders with lead time, recurring options if possible, in-app notification inbox plus browser notifications with permission and service-worker support when supported. Clearly explain browser/PWA limitations: device notification permissions and browser support; no guarantee of offline push when closed. Users can snooze, complete, reschedule.
5) Habits: simple habit builder, frequencies/duration/target, completion tracking, weekly summary, missing-day recovery suggestions without judgement.
6) Notes: functioning quick notes, full editor, searchable, optional links to tasks/events. Unified global search across internal content if feasible.
7) Smart Assist: meaningful detection for overdue task, approaching deadline with no time block, overlapped events, repeated snoozing, overloaded day. Only suggest after meaningful threshold and respect Quiet/Balanced/Active settings, deduplicate and snooze suggestions, 'Don't suggest again' control. Use actionable suggestions; no intrusive endless alerts.
8) Activity & change history: persist previous and new event start/end times, old/new task deadline/status, time of change and actor/source; readable item timeline. Users can see "moved from 10 AM to 2 PM" and revert eligible PERSONAL scheduling edits; do NOT imply external reversions unless connected.
9) Offline-first behavior: add/edit notes/tasks/events/habits locally when disconnected, preserve user state through reload, clear sync status. Prefer IndexedDB with a reliable library and an app data layer; don't rely on ephemeral in-memory-only state. Make it installable as PWA if feasible. Safely design for later cloud syncing, with an explicit pending/sync interface only when actual sync exists.
10) Integrations: build a well-designed Connect Apps page with Google Calendar, Slack, Asana, Jira cards showing 'Not connected' and what each WOULD enable; when provider OAuth and backend credentials are missing, use honest 'Setup required' rather than fake connection toggles. MVP scope: community edition may include basic calendar/ICS import/export; premium later offers two-way Google Calendar, Asana/Jira assigned tasks, Slack followups. Editable personal calendar time blocks MUST NOT implicitly update Jira task due dates; show proposed affected source, ask for approval, and clearly distinguish planned focus blocks vs external deadlines. Add a meaningful integration permission/scope UI.
11) Settings & trust: personal profile, timezone, quiet hours, reminder sensitivity, privacy controls including whether notes/task data are eligible for AI context, assistant memory view/edit/clear, external action approval preferences, export JSON/ICS where practical, dark mode, reset demo.
12) Community vs Cloud: open-source COMMUNITY is a usable offline planner (calendar, notes, tasks, reminders, basic habits, local history, import/export, manual layouts). Cloud/Pro is a FUTURE tier offering managed contextual AI, proactive cross-app review, real cloud sync, automated backup, advanced integrations, enhanced history/automation. In-app plan comparison is fine, but NEVER fake paid checkout, Stripe subscription, or cloud sync. If account auth/database available with Lovable Cloud, build a sensible foundation, but do not compromise first-run local functionality.
13) Mobile & web: single responsive web app/PWA now, not claim to have released Android/iOS native apps.
14) Error handling, accessibility, validation, functional toolbar items and menus. Avoid dead-end buttons.

CRITICAL REALISM:
- Never show fabricated "Slack/Asana connected" or external updates as real; demonstrate scenarios in clearly labeled demo mode only.
- If AI integration is not ready, show meaningful local command parser/scheduling assistant fallback with explicit label; no misleading claim that external connected sources have been reviewed.
- A local reminder is distinct from a push notification; do not promise that browser notifications fire when the app/PWA is closed unless implemented reliably.
- Support production-minded data isolation where cloud auth is added; no sensitive API secrets client-side.
- Design the data model (events, tasks, reminders, habits, notes, messages, task conversations, activity log, saved preferences, integrations) cleanly enough for an eventual hosted service and sync.
- Start with robust end-to-end flows instead of dozens of decorative screens. Prioritize actual usable Today, Assistant, Tasks, Calendar and contextual task conversations.
- Place a clear 'Demo' entry point for exploration and showcase elegant, plausible content only after opting into demo.

Acceptance criteria: New user can create a task via simple UI or assistant command, have a task-specific conversation, schedule work on a calendar, reschedule it and inspect its history, create/complete a habit, write a note, configure assistant intervention setting, see consistent persistent data after refresh, and use the app at narrow mobile width. User should be able to clearly understand what is truly functional vs future premium or unconnected external integrations.

Please implement the actual application and thoroughly polish its layout and flows.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/e6cf7a4f-2044-428a-abbc-cc2f5db51cf9).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

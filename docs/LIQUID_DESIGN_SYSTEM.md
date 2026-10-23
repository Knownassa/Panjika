# Panjika — Liquid Intelligence Design System

**Status:** Proposed and ready for local implementation. **Not yet installed in runtime.**  
**Baseline:** `main` at `83a428dcc573f30e7a04a018c517e35666b8fa86`.  
**Product:** Panjika, a quiet AI personal assistant that organizes time, tasks and daily commitments.

## Vision

The visual idea is **time as a flowing material**. Panjika feels alive by letting related controls merge, separate, and gently move in response to real actions. Motion communicates state, rather than decorating everything.

**Keep:** existing TanStack Start app, React 19, Tailwind + shadcn, Zustand/IndexedDB, PostgreSQL/Drizzle, working pages and task histories.  
**Reject:** generic SaaS dashboards, permanent gradient animations, full-page shader backgrounds, fake assistant thinking, gratuitous bouncing, unusable mobile controls.

## Verified free Libraries.dev packages

Official source: https://libraries.dev/ and https://github.com/Jakubantalik/Libraries.dev. These five npm packages are MIT-licensed; the paid Pro/Studio workbench is optional. Preserve license notices. Verify actual package props in their versioned documentation before usage.

| Package | Purpose | Panjika usage | Timing |
|---|---|---|---|
| `liquid-gooey` | Organic merge/morph | Assistant action launcher, quick capture and contextual task action menu | P0 |
| `thinking-orbs` | AI processing states | Actual AI working / planning / searching indicators | P0 |
| `border-beam` | Animated focus border | One active, relevant action proposal awaiting user approval | P1 |
| `metal-fx` | Premium liquid metal | Optional AI identity accent, focus mode, not every button | P2 |
| `img-fx` + `three` | Image loading/reveal | Only when genuine image generation exists | Future |

Read actual docs: 
- https://libraries.dev/gooey
- https://libraries.dev/orbs
- https://libraries.dev/beam
- https://libraries.dev/metal
- https://libraries.dev/image

Author-provided optional agent skill: https://www.skills.sh/jakubantalik/libraries.dev/libraries-dev — inspect scripts and instructions before installing.

**Dependency rule:** Start with only `liquid-gooey` and `thinking-orbs`, then add `border-beam` once tested. Don't add the rest just to claim all five are in use. Use the available project package manager and update the lockfile normally; never hand-edit it.

## Tokens: Fluid Pearl / Midnight Ink

| Design token | Light | Dark |
|---|---|---|
| Canvas | `#F5F6F4` | `#11151B` |
| Surface | `#FFFFFF` | `#1B222C` |
| Surface alt | `#ECEFEC` | `#232B37` |
| Text | `#202734` | `#EEF2F7` |
| Muted text | `#707986` | `#A3ACB7` |
| Border | `#E2E6E5` | `#313C49` |
| AI accent | `#6655E8` | `#AFA1FF` |
| AI accent soft | `#ECE9FF` | `#34305B` |
| Success | `#64C5A5` | `#6ADBB4` |
| Attention | `#DB9A56` | `#E8B77B` |

Use existing CSS variables and Tailwind tokens, not per-component inline palette values. Keep accessible text contrast. Geist or Inter for functional UI; Newsreader only for discreet editorial headings. Lucide remains the icon system.

Radius: standard control 12–14px; card 18–20px; elevated panel 24px; assistant launch control is round.

## Motion grammar

- Press and hover: 100–160ms.
- Context panel: 180–280ms.
- Gooey action menu: 350–550ms.
- Applied change acknowledgement: 250–400ms, once.
- Loops only while a true operation is pending.
- Honor `prefers-reduced-motion`. Provide user motion intensity: Full / Subtle (default) / Off. Fall back to plain controls when performance degrades.
- Never animate task list scrolling or the entire calendar grid with shaders. Do not block pointer/keyboard interaction or focus outlines.

## Signature interaction specifications

### Panjika Pearl (P0)

A single floating round assistant/quick-capture action. Press opens **up to four** organic blobs: New Task, Set Reminder, Block Time, Quick Note. Close recombines them. Use `Liquid` and `Liquid.Item` from `liquid-gooey`.

- Buttons must remain semantic native buttons, with visible focus and screen reader labels.
- Closed actions must NOT be tabbable or clickable.
- Escape and outside-click close the menu; sensible focus restoration.
- Keep within mobile viewport and above safe-area/bottom navigation.
- Provide ordinary menu access if reduced motion is enabled.
- Behaviors must invoke real existing task/reminder/event/note flows, not dead buttons.

Official publicly documented basic pattern:

```tsx
import { Liquid } from 'liquid-gooey';

<Liquid blur={6} contrast={18} fill="var(--primary)">
  <Liquid.Item x={open ? -54 : 0} y={open ? -34 : 0} transition="bouncy">
    <button aria-label="New task" onClick={openTask}>+</button>
  </Liquid.Item>
  <Liquid.Item>
    <button aria-expanded={open} onClick={() => setOpen(!open)}>Menu</button>
  </Liquid.Item>
</Liquid>
```

This is an **API sketch**, not a verified ready-to-merge component. Inspect actual installed API and avoid overlapping hidden hit targets in the final implementation.

### Thinking Orb (P0)

Show a real state, not indefinite fake AI thinking. For example:

```tsx
import { ThinkingOrb } from 'thinking-orbs';

<div role="status" aria-live="polite">
  <ThinkingOrb state="working" size={20} />
  <span>Checking free time…</span>
</div>
```

Stop the animation when complete, offline, errored or cancelled.

### Action Beam (P1)

A faint `BorderBeam` may mark **one** assistant proposal that needs user confirmation. It turns off once confirmed/dismissed. Don't put it around every card or navigation item.

### Metal and Image FX (future)

`metal-fx` only for a selectively lazy-loaded assistant accent if it performs well on low-end integrated graphics. `img-fx` is an image generator/reveal loader; skip until Panjika actually has an image feature.

## Per-screen visual behavior

| Screen | Fluid behavior | Static foundation |
|---|---|---|
| Today | Pearl expands quick capture, low-key contextual assistant prompt | Timeline, priorities, reminders |
| Assistant | Orb during genuine work, gooey composer actions, Beam on approval | Message history |
| Calendar | Smooth event reschedule, contextual event action cluster | Stable time grid |
| Tasks | Context actions expand from selected task; conversations glide in | Titles, status, deadlines |
| Habits | Subtle one-off completed-state pulse | Daily/weekly tracking |
| Notes | Small contextual create options | Editor and reading surface |
| Settings | Motion preference preview | Consistent accessible forms |

Do not place effects behind every item, on the background, or around unreadable text.

## Local implementation protocol

1. Read `AGENTS.md` and `TASKS.md`. The task ledger currently indicates unfinished F-006 (DB-backed assistant-to-calendar workflow). Complete/reconcile that or explicitly record a priority change. Do not silently supersede it.
2. Create one UI ticket (e.g. F-012: Liquid Intelligence foundation) with acceptance criteria and test evidence.
3. Work on `feat/liquid-intelligence-ui` branch, preserving local uncommitted files.
4. Install `liquid-gooey` and `thinking-orbs` using a real local package manager, with updated lockfile.
5. Build Panjika Pearl in isolation, integrate only in Today and Assistant.
6. Add assistant Orb tied to real request lifecycle.
7. Verify click/touch/keyboard/mobile/low-motion in real browser; run tsc, lint, tests, build; fix regressions.
8. Only after successful review, add `border-beam` to a single actionable suggestion.
9. Test on modest integrated graphics with both light and dark themes.
10. Update `TASKS.md` with actual outcomes. Don't invent tests, screenshots, provider calls, or integrations.

## Acceptance criteria

- Existing calendar/task/assistant data flows still work.
- Pearl opens/closes correctly, and each action works; keyboard and touch interaction are sound.
- Hidden gooey elements cannot intercept clicks or keyboard focus.
- Orb indicates only genuine processing and stops correctly on cancel/error.
- Reduced-motion and Motion Off remove nonessential effects.
- No action cards claim success before database/local mutation succeeds.
- No clipping on 320px-wide screens, keyboard overlap, or horizontal overflow.
- Effects are paused/unmounted off-screen and are not visibly janky on integrated graphics.
- Full test/typecheck/lint/build run is documented and passing before merge.

## Agent handoff

> Use this file as the Panjika visual source of truth. Adopt **Liquid Intelligence**, not a generic SaaS redesign. The first UI implementation is a functional gooey capture/assistant action cluster, then a real-state Thinking Orb. Preserve all completed screens, working app logic, and the PostgreSQL milestone. Do not add all five libraries at once. Respect reduced motion and low-spec hardware. Record progress in TASKS.md with actual browser checks and tests.

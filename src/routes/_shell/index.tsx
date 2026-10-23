import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Check, Plus, Sparkles } from "lucide-react";

import { useApp } from "@/lib/store";
import {
  addDays,
  dayKey,
  expandEvents,
  fmtRange,
  fmtTime,
  minutesBetween,
  relDay,
  startOfDay,
} from "@/lib/dates";
import { CATEGORY_DOT } from "@/lib/category-style";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// No head() here: the home route inherits title/description/og/twitter from
// __root.tsx, and ships no og:image so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/_shell/")({
  component: Today,
});

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="px-3 py-3 text-center">
      <p className="font-display text-2xl font-semibold leading-none tabular-nums">{value}</p>
      <p className="eyebrow mt-1.5">{label}</p>
    </div>
  );
}

function Today() {
  const tasks = useApp((s) => s.tasks);
  const events = useApp((s) => s.events);
  const reminders = useApp((s) => s.reminders);
  const addTask = useApp((s) => s.addTask);
  const updateTask = useApp((s) => s.updateTask);
  const [draft, setDraft] = useState("");

  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = addDays(todayStart, 1);
  const todayKey = dayKey(now);

  const todayEvents = expandEvents(events, todayStart, todayEnd);
  const dueToday = tasks
    .filter((t) => t.status !== "done" && (!t.due || dayKey(t.due) <= todayKey))
    .sort((a, b) => (a.due ?? "9999").localeCompare(b.due ?? "9999"));
  const openCount = tasks.filter((t) => t.status !== "done").length;
  const doneToday = tasks.filter(
    (t) => t.status === "done" && dayKey(t.updatedAt) === todayKey,
  ).length;
  const focusMin = todayEvents
    .filter((e) => e.kind === "focus")
    .reduce((sum, e) => sum + minutesBetween(e.start, e.end), 0);
  const nextReminder = reminders
    .filter((r) => r.status === "pending")
    .sort((a, b) => a.at.localeCompare(b.at))[0];

  const capture = () => {
    const title = draft.trim();
    if (!title) return;
    addTask({ title });
    setDraft("");
  };

  return (
    <div className="space-y-7">
      <section aria-label="Today at a glance" className="animate-rise">
        <div className="grid grid-cols-3 divide-x divide-border overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
          <Stat label="Due" value={dueToday.length} />
          <Stat label="Blocks" value={todayEvents.length} />
          <Stat label="Done" value={doneToday} />
        </div>
        <p className="mt-2 px-1 text-xs text-muted-foreground">
          {focusMin > 0
            ? `${Math.round((focusMin / 60) * 10) / 10}h of focus reserved today · ${openCount} open`
            : `${openCount} open ${openCount === 1 ? "task" : "tasks"}`}
        </p>
      </section>

      <section aria-labelledby="today-schedule">
        <h2 id="today-schedule" className="eyebrow mb-2">
          Today’s schedule
        </h2>
        {todayEvents.length === 0 ? (
          <div className="flex items-center gap-2.5 rounded-2xl border border-dashed border-border px-3.5 py-4 text-sm text-muted-foreground">
            <Sparkles className="size-4 shrink-0 text-primary/70" aria-hidden />
            Nothing scheduled. Ask the assistant to block time for you.
          </div>
        ) : (
          <ul className="space-y-2">
            {todayEvents.map((e) => (
              <li
                key={`${e.id}-${e.occurrence}`}
                className="flex gap-3 rounded-2xl border border-border bg-card py-2.5 pl-2 pr-3 shadow-soft transition-shadow hover:shadow-float"
              >
                <span className="w-12 shrink-0 pt-0.5 text-right text-[11px] font-medium tabular-nums text-muted-foreground">
                  {fmtTime(e.start)}
                </span>
                <span
                  aria-hidden
                  className={`mt-0.5 w-[3px] shrink-0 rounded-full ${
                    e.kind === "focus" ? "bg-primary" : "bg-border"
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium leading-snug">{e.title}</p>
                  <p className="text-[11px] tabular-nums text-muted-foreground">
                    {fmtRange(e.start, e.end)}
                    {e.kind === "focus" ? " · focus" : ""}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="today-priorities">
        <div className="mb-2 flex items-baseline justify-between">
          <h2 id="today-priorities" className="eyebrow">
            Due and overdue
          </h2>
          <span className="text-[11px] tabular-nums text-muted-foreground">{openCount} open</span>
        </div>
        {dueToday.length === 0 ? (
          <div className="flex items-center gap-2.5 rounded-2xl border border-dashed border-border px-3.5 py-4 text-sm text-muted-foreground">
            <Sparkles className="size-4 shrink-0 text-primary/70" aria-hidden />
            All clear for today. Add a task below or tell the assistant about it.
          </div>
        ) : (
          <ul className="space-y-2">
            {dueToday.map((t) => (
              <li
                key={t.id}
                className="flex items-start gap-3 rounded-2xl border border-border bg-card p-3 shadow-soft"
              >
                <button
                  type="button"
                  onClick={() => updateTask(t.id, { status: "done" })}
                  aria-label={`Mark “${t.title}” complete`}
                  className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2 border-muted-foreground/25 text-transparent transition-colors hover:border-primary hover:bg-primary-soft hover:text-primary"
                >
                  <Check className="size-3" strokeWidth={3} />
                </button>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium leading-snug">{t.title}</p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-muted-foreground">
                    <span
                      className={`size-1.5 rounded-full ${CATEGORY_DOT[t.category]}`}
                      aria-hidden
                    />
                    <span>{t.due ? `${relDay(t.due)} ${fmtTime(t.due)}` : "No due date"}</span>
                    {t.priority === 1 && <span className="font-semibold text-warning">High</span>}
                    {t.postponeCount > 0 && <span>· postponed {t.postponeCount}×</span>}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="today-capture">
        <h2 id="today-capture" className="eyebrow mb-2">
          Quick capture
        </h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            capture();
          }}
          className="flex items-center gap-2 rounded-full border border-border bg-card p-1.5 pl-4 shadow-soft transition-shadow focus-within:shadow-float"
        >
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Add a task…"
            aria-label="New task title"
            className="h-9 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
          />
          <Button
            type="submit"
            size="icon"
            className="size-9 shrink-0 rounded-full"
            disabled={!draft.trim()}
            aria-label="Add task"
          >
            <Plus className="size-4" />
          </Button>
        </form>
      </section>

      {nextReminder && (
        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <span className="size-1.5 rounded-full bg-warning" aria-hidden />
          Next reminder: {nextReminder.title} · {relDay(nextReminder.at)} {fmtTime(nextReminder.at)}
        </p>
      )}
    </div>
  );
}

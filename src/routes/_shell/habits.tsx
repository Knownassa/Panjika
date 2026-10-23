import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { BookOpen, Check, Flame, Plus, Trash2 } from "lucide-react";

import { useApp } from "@/lib/store";
import { addDays, dayKey } from "@/lib/dates";
import type { Habit } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, Empty, Section } from "@/components/Screen";

export const Route = createFileRoute("/_shell/habits")({
  component: HabitsPage,
});

const DAY_INITIALS = ["S", "M", "T", "W", "T", "F", "S"];
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Consecutive scheduled days completed, counting back from today. */
function streakOf(habit: Habit): number {
  const done = new Set(habit.completions);
  let count = 0;
  let day = new Date();
  for (let i = 0; i < 120; i += 1) {
    if (habit.days.includes(day.getDay())) {
      if (done.has(dayKey(day))) count += 1;
      else if (i > 0) break;
    }
    day = addDays(day, -1);
  }
  return count;
}

function HabitCard({ habit }: { habit: Habit }) {
  const toggleHabitDay = useApp((s) => s.toggleHabitDay);
  const deleteHabit = useApp((s) => s.deleteHabit);
  const done = new Set(habit.completions);
  const last7 = Array.from({ length: 7 }, (_, i) => addDays(new Date(), i - 6));
  const streak = streakOf(habit);

  return (
    <Card className="space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{habit.name}</p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            {habit.days.length === 0
              ? "No days set"
              : habit.days.map((d) => DAY_NAMES[d]?.slice(0, 3)).join(" · ")}
            {habit.durationMin ? ` · ${habit.durationMin} min` : ""}
          </p>
        </div>
        <span className="flex shrink-0 items-center gap-1 rounded-full bg-warning-soft px-2 py-1 text-[11px] font-medium text-warning">
          <Flame className="size-3" aria-hidden />
          {streak}
          <span className="sr-only"> day streak</span>
        </span>
      </div>

      <div className="grid grid-cols-7 gap-1">
        {last7.map((d) => {
          const key = dayKey(d);
          const isDone = done.has(key);
          const scheduled = habit.days.includes(d.getDay());
          return (
            <button
              key={key}
              type="button"
              onClick={() => toggleHabitDay(habit.id, key)}
              aria-pressed={isDone}
              aria-label={`${DAY_NAMES[d.getDay()]} ${d.getDate()} — ${isDone ? "done" : "not done"}`}
              className={`flex flex-col items-center gap-1 rounded-lg py-1.5 text-[10px] transition-colors ${
                isDone
                  ? "bg-primary text-primary-foreground"
                  : scheduled
                    ? "border border-border bg-canvas/60 text-muted-foreground hover:bg-accent"
                    : "text-muted-foreground/40 hover:bg-accent"
              }`}
            >
              <span aria-hidden>{DAY_INITIALS[d.getDay()]}</span>
              <span className="grid size-4 place-items-center rounded-full tabular-nums">
                {isDone ? <Check className="size-3" strokeWidth={3} /> : d.getDate()}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex justify-end">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => deleteHabit(habit.id)}
          className="h-7 rounded-full px-2 text-[11px] text-muted-foreground"
        >
          <Trash2 className="size-3" /> Remove
        </Button>
      </div>
    </Card>
  );
}

function HabitsPage() {
  const habits = useApp((s) => s.habits);
  const addHabit = useApp((s) => s.addHabit);
  const [name, setName] = useState("");
  const [days, setDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [composing, setComposing] = useState(false);

  const toggleDay = (d: number) =>
    setDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort()));

  const create = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    addHabit({ name: trimmed, days, durationMin: 20, timeOfDay: "any" });
    setName("");
    setComposing(false);
  };

  const active = habits.filter((h) => !h.archived);

  return (
    <div className="space-y-6">
      <Section
        title="Your habits"
        action={
          <Button
            variant="ghost"
            size="sm"
            className="h-7 rounded-full px-2 text-primary"
            onClick={() => setComposing((v) => !v)}
            aria-expanded={composing}
          >
            <Plus className="size-3.5" /> New
          </Button>
        }
      >
        {composing && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              create();
            }}
            className="space-y-3 rounded-2xl border border-primary/25 bg-primary-soft/30 p-3"
          >
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Read for 20 minutes"
              aria-label="Habit name"
              autoFocus
            />
            <div className="flex justify-between gap-1">
              {DAY_INITIALS.map((label, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => toggleDay(i)}
                  aria-pressed={days.includes(i)}
                  aria-label={DAY_NAMES[i]}
                  className={`size-9 rounded-full text-xs font-medium transition-colors ${
                    days.includes(i)
                      ? "bg-primary text-primary-foreground"
                      : "border border-border bg-card text-muted-foreground"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <Button type="submit" size="sm" className="rounded-full" disabled={!name.trim()}>
                Create habit
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="rounded-full"
                onClick={() => setComposing(false)}
              >
                Cancel
              </Button>
            </div>
          </form>
        )}

        {active.length === 0 ? (
          <Empty
            icon={BookOpen}
            title="No habits yet."
            hint="Habits show up on Today once you create one — try three evenings a week."
          />
        ) : (
          <div className="space-y-3">
            {active.map((h) => (
              <HabitCard key={h.id} habit={h} />
            ))}
          </div>
        )}
      </Section>
    </div>
  );
}

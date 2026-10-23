import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { addDays as dfAddDays, format, isSameDay, isToday, startOfWeek } from "date-fns";
import { CalendarDays, Plus, Trash2 } from "lucide-react";

import { useApp } from "@/lib/store";
import {
  addDays,
  addMinutes,
  dayKey,
  expandEvents,
  fmtRange,
  fmtTime,
  startOfDay,
} from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Empty } from "@/components/Screen";

export const Route = createFileRoute("/_shell/calendar")({
  component: CalendarPage,
});

const DURATIONS = [30, 45, 60, 90, 120] as const;

function CalendarPage() {
  const events = useApp((s) => s.events);
  const addEvent = useApp((s) => s.addEvent);
  const deleteEvent = useApp((s) => s.deleteEvent);

  const [selected, setSelected] = useState(() => startOfDay(new Date()));
  const [composing, setComposing] = useState(false);
  const [title, setTitle] = useState("");
  const [time, setTime] = useState("09:00");
  const [duration, setDuration] = useState<number>(60);

  const weekStart = startOfWeek(selected, { weekStartsOn: 1 });
  const week = Array.from({ length: 7 }, (_, i) => dfAddDays(weekStart, i));

  const dayStart = startOfDay(selected);
  const agenda = expandEvents(events, dayStart, addDays(dayStart, 1));

  const create = () => {
    const trimmed = title.trim();
    if (!trimmed) return;
    const [hours, minutes] = time.split(":").map(Number);
    const start = new Date(dayStart);
    start.setHours(hours ?? 9, minutes ?? 0, 0, 0);
    addEvent({
      title: trimmed,
      start: start.toISOString(),
      end: addMinutes(start, duration).toISOString(),
      kind: "event",
      repeat: "none",
      notes: "",
    });
    setTitle("");
    setComposing(false);
  };

  return (
    <div className="space-y-6">
      <section aria-label="Week" className="space-y-2">
        <div className="flex items-baseline justify-between">
          <h2 className="eyebrow">{format(weekStart, "MMMM yyyy")}</h2>
          <button
            type="button"
            onClick={() => setSelected(startOfDay(new Date()))}
            className="text-xs font-medium text-primary"
          >
            Today
          </button>
        </div>
        <div className="grid grid-cols-7 gap-1">
          {week.map((d) => {
            const selectedDay = isSameDay(d, selected);
            const count = expandEvents(events, startOfDay(d), addDays(startOfDay(d), 1)).length;
            return (
              <button
                key={d.toISOString()}
                type="button"
                onClick={() => setSelected(startOfDay(d))}
                aria-pressed={selectedDay}
                aria-label={`${format(d, "EEEE d MMMM")}${count ? `, ${count} events` : ""}`}
                className={`flex flex-col items-center gap-1 rounded-xl border px-1 py-2 transition-colors ${
                  selectedDay
                    ? "border-primary/40 bg-primary-soft text-primary"
                    : "border-border bg-card text-foreground hover:bg-accent"
                }`}
              >
                <span className="text-[10px] uppercase tracking-wide opacity-70">
                  {format(d, "EE").slice(0, 2)}
                </span>
                <span className="text-sm font-semibold tabular-nums">{format(d, "d")}</span>
                <span
                  aria-hidden
                  className={`size-1 rounded-full ${count ? "bg-primary" : "bg-transparent"}`}
                />
              </button>
            );
          })}
        </div>
      </section>

      <section aria-label="Agenda" className="space-y-2">
        <div className="flex items-baseline justify-between">
          <h2 className="eyebrow">
            {isToday(selected) ? "Today" : format(selected, "EEEE d MMMM")}
          </h2>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 rounded-full px-2 text-primary"
            onClick={() => setComposing((v) => !v)}
            aria-expanded={composing}
          >
            <Plus className="size-3.5" /> Add
          </Button>
        </div>

        {composing && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              create();
            }}
            className="space-y-2 rounded-2xl border border-primary/25 bg-primary-soft/30 p-3"
          >
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What is it?"
              aria-label="Event title"
              autoFocus
            />
            <div className="flex gap-2">
              <Input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                aria-label="Start time"
                className="w-28"
              />
              <select
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                aria-label="Duration"
                className="h-9 flex-1 rounded-md border border-input bg-transparent px-2 text-sm"
              >
                {DURATIONS.map((d) => (
                  <option key={d} value={d}>
                    {d} minutes
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-2">
              <Button type="submit" size="sm" className="rounded-full" disabled={!title.trim()}>
                Add event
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

        {agenda.length === 0 ? (
          <Empty
            icon={CalendarDays}
            title="Nothing on this day."
            hint="Add an event above, or ask the assistant to block time for you."
          />
        ) : (
          <ul className="space-y-2">
            {agenda.map((e) => (
              <li
                key={`${e.id}-${e.occurrence}`}
                className="group flex gap-3 rounded-2xl border border-border bg-card py-2.5 pl-2 pr-2 shadow-soft"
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
                    {e.repeat !== "none" ? ` · repeats ${e.repeat}` : ""}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Delete “${e.title}”`}
                  onClick={() => deleteEvent(e.id)}
                  className="size-7 shrink-0 rounded-full text-muted-foreground opacity-0 transition-opacity focus-visible:opacity-100 group-hover:opacity-100"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </li>
            ))}
          </ul>
        )}
        <p className="px-1 text-[11px] text-muted-foreground">
          {agenda.length} {agenda.length === 1 ? "block" : "blocks"} on{" "}
          {dayKey(selected) === dayKey(new Date()) ? "today" : format(selected, "d MMMM")}
        </p>
      </section>
    </div>
  );
}

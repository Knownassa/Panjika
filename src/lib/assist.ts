// Smart Assist: transparent, rule-based checks that only surface when the plan
// is actually at risk. Thresholds scale with the Quiet / Balanced / Active mode.
import type { AssistMode, CalEvent, Dismissal, Reminder, Task } from "./types";
import { addDays, expandEvents, minutesBetween, overlaps, startOfDay } from "./dates";

export interface Suggestion {
  key: string;
  kind: "overdue" | "deadline" | "conflict" | "snooze" | "overload" | "postpone";
  severity: "high" | "medium";
  title: string;
  detail: string;
  why: string;
  action?: { label: string; command?: string; to?: string; taskId?: string };
}

const T = {
  quiet: {
    deadlineH: 24,
    overloadMin: 600,
    snooze: 4,
    postpone: 4,
    kinds: ["overdue", "conflict", "deadline"],
  },
  balanced: {
    deadlineH: 48,
    overloadMin: 480,
    snooze: 3,
    postpone: 3,
    kinds: ["overdue", "conflict", "deadline", "snooze", "overload", "postpone"],
  },
  active: {
    deadlineH: 72,
    overloadMin: 420,
    snooze: 2,
    postpone: 2,
    kinds: ["overdue", "conflict", "deadline", "snooze", "overload", "postpone"],
  },
} as const;

export function computeSuggestions({
  tasks,
  events,
  reminders,
  mode,
  dismissals,
  now = new Date(),
}: {
  tasks: Task[];
  events: CalEvent[];
  reminders: Reminder[];
  mode: AssistMode;
  dismissals: Record<string, Dismissal>;
  now?: Date;
}): Suggestion[] {
  const th = T[mode];
  const out: Suggestion[] = [];
  const open = tasks.filter((t) => t.status !== "done");

  for (const t of open) {
    if (t.due && new Date(t.due) < now) {
      out.push({
        key: `overdue:${t.id}:${t.due}`,
        kind: "overdue",
        severity: "high",
        title: `“${t.title}” is overdue`,
        detail: "Pick a realistic new time instead of letting it linger.",
        why: "Due date has passed and the task is still open.",
        action: {
          label: "Move to tomorrow",
          command: `Move “${t.title}” to tomorrow`,
          taskId: t.id,
        },
      });
      continue;
    }
    if (t.due) {
      const hrs = (new Date(t.due).getTime() - now.getTime()) / 36e5;
      const reserved = events
        .filter((e) => e.taskId === t.id)
        .reduce((a, e) => a + minutesBetween(e.start, e.end), 0);
      const need = t.estimateMin ?? 0;
      if (hrs > 0 && hrs < th.deadlineH && need >= 30 && reserved < need * 0.5) {
        out.push({
          key: `deadline:${t.id}:${t.due}`,
          kind: "deadline",
          severity: "high",
          title: `“${t.title}” is due soon with little time reserved`,
          detail: `${Math.round(reserved)} of ~${need} min blocked, due in ${Math.round(hrs)}h.`,
          why: `Deadline within ${th.deadlineH}h and less than half the estimate is on your calendar.`,
          action: { label: "Reserve time", to: `/tasks/${t.id}`, taskId: t.id },
        });
      }
    }
    if (t.postponeCount >= th.postpone) {
      out.push({
        key: `postpone:${t.id}:${t.postponeCount}`,
        kind: "postpone",
        severity: "medium",
        title: `“${t.title}” has been pushed ${t.postponeCount} times`,
        detail: "Maybe it's too big, unclear, or no longer needed. Splitting it can help.",
        why: `Postponed at least ${th.postpone} times.`,
        action: { label: "Open task", to: `/tasks/${t.id}`, taskId: t.id },
      });
    }
  }

  const from = startOfDay(now);
  const occ = expandEvents(events, from, addDays(from, 7));
  const seen = new Set<string>();
  for (let i = 0; i < occ.length; i++)
    for (let j = i + 1; j < occ.length; j++) {
      const a = occ[i];
      const b = occ[j];
      if (!a || !b) continue;
      if (new Date(b.start) >= new Date(a.end)) break;
      if (overlaps(a, b)) {
        const key = `conflict:${a.id}:${b.id}:${a.start.slice(0, 10)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({
          key,
          kind: "conflict",
          severity: "high",
          title: `“${a.title}” overlaps “${b.title}”`,
          detail: new Date(a.start).toLocaleDateString(undefined, {
            weekday: "long",
            month: "short",
            day: "numeric",
          }),
          why: "Two calendar items share the same time.",
          action: { label: "Open calendar", to: "/calendar" },
        });
      }
    }

  for (let d = 0; d < 3; d++) {
    const day = addDays(from, d);
    const mins = expandEvents(events, day, addDays(day, 1)).reduce(
      (a, e) => a + minutesBetween(e.start, e.end),
      0,
    );
    if (mins > th.overloadMin)
      out.push({
        key: `overload:${day.toISOString().slice(0, 10)}`,
        kind: "overload",
        severity: "medium",
        title: `${d === 0 ? "Today" : d === 1 ? "Tomorrow" : day.toLocaleDateString(undefined, { weekday: "long" })} looks overloaded`,
        detail: `${Math.round(mins / 60)}h scheduled. Consider moving a focus block.`,
        why: `More than ${th.overloadMin / 60}h of scheduled time.`,
        action: { label: "Review day", to: "/calendar" },
      });
  }

  for (const r of reminders)
    if (r.status !== "done" && r.snoozeCount >= th.snooze)
      out.push({
        key: `snooze:${r.id}:${r.snoozeCount}`,
        kind: "snooze",
        severity: "medium",
        title: `You've snoozed “${r.title}” ${r.snoozeCount} times`,
        detail: "Want to pick a better time, or turn it into a task?",
        why: `Snoozed at least ${th.snooze} times.`,
        action: { label: "Make it a task", command: `Add task ${r.title}` },
      });

  const ts = now.getTime();
  return out.filter((s) => {
    if (!(th.kinds as readonly string[]).includes(s.kind)) return false;
    const d = dismissals[s.key] ?? dismissals[`kind:${s.kind}`];
    if (d?.never) return false;
    if (d?.until && d.until > ts) return false;
    return true;
  });
}

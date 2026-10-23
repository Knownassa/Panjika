import { addDays, addMinutes, format, isSameDay, isToday, isTomorrow, startOfDay } from "date-fns";

export { addDays, addMinutes, isSameDay, startOfDay };

export const dayKey = (d: Date | string) => format(new Date(d), "yyyy-MM-dd");

export function formatDayTime(iso: string) {
  const d = new Date(iso);
  const t = format(d, d.getMinutes() ? "h:mm a" : "h a");
  if (isToday(d)) return `today ${t}`;
  if (isTomorrow(d)) return `tomorrow ${t}`;
  return `${format(d, "EEE, MMM d")} ${t}`;
}

export const fmtTime = (iso: string) => {
  const d = new Date(iso);
  return format(d, d.getMinutes() ? "h:mm a" : "h a");
};

export const fmtRange = (a: string, b: string) => `${fmtTime(a)} – ${fmtTime(b)}`;

export function relDay(iso: string) {
  const d = new Date(iso);
  if (isToday(d)) return "Today";
  if (isTomorrow(d)) return "Tomorrow";
  return format(d, "EEE, MMM d");
}

export const overlaps = (a: { start: string; end: string }, b: { start: string; end: string }) =>
  new Date(a.start) < new Date(b.end) && new Date(b.start) < new Date(a.end);

export const minutesBetween = (a: string, b: string) =>
  Math.round((new Date(b).getTime() - new Date(a).getTime()) / 60000);

/** Expand repeating events into concrete occurrences for a date range. */
export function expandEvents<T extends { id: string; start: string; end: string; repeat: string }>(
  events: T[],
  from: Date,
  to: Date,
) {
  const out: (T & { occurrence: string })[] = [];
  for (const e of events) {
    const s = new Date(e.start);
    const dur = new Date(e.end).getTime() - s.getTime();
    if (e.repeat === "none") {
      if (s < to && new Date(e.end) > from) out.push({ ...e, occurrence: e.start });
      continue;
    }
    for (let d = startOfDay(from); d < to; d = addDays(d, 1)) {
      if (d < startOfDay(s)) continue;
      const dow = d.getDay();
      if (e.repeat === "weekdays" && (dow === 0 || dow === 6)) continue;
      if (e.repeat === "weekly" && dow !== s.getDay()) continue;
      const st = new Date(d);
      st.setHours(s.getHours(), s.getMinutes(), 0, 0);
      out.push({
        ...e,
        start: st.toISOString(),
        end: new Date(st.getTime() + dur).toISOString(),
        occurrence: st.toISOString(),
      });
    }
  }
  return out.sort((a, b) => a.start.localeCompare(b.start));
}

/** Find first free slot of `min` minutes on `day` within work hours. */
export function findFreeSlot(
  day: Date,
  min: number,
  busy: { start: string; end: string }[],
  workStart: number,
  workEnd: number,
) {
  const base = startOfDay(day);
  const nowMs = Date.now();
  for (let m = workStart * 60; m + min <= workEnd * 60; m += 30) {
    const start = addMinutes(base, m);
    if (start.getTime() < nowMs) continue;
    const slot = { start: start.toISOString(), end: addMinutes(start, min).toISOString() };
    if (!busy.some((b) => overlaps(b, slot))) return slot;
  }
  return null;
}

export const toLocalInput = (iso?: string) =>
  iso ? format(new Date(iso), "yyyy-MM-dd'T'HH:mm") : "";
export const fromLocalInput = (v: string) => (v ? new Date(v).toISOString() : undefined);

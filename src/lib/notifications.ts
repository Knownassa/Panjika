// Reminder watcher: checks due reminders every 30s, moves them to the inbox and
// fires a browser notification when the user granted permission. Repeating
// reminders roll forward to their next occurrence instead of firing once.
import { addDays, startOfDay } from "./dates";
import { useApp } from "./store";

let timer: ReturnType<typeof setInterval> | undefined;

function nextOccurrence(at: Date, repeat: "daily" | "weekdays" | "weekly"): Date {
  const base = addDays(startOfDay(at), 1);
  const out = new Date(base);
  out.setHours(at.getHours(), at.getMinutes(), 0, 0);
  if (repeat === "weekdays") {
    while (out.getDay() === 0 || out.getDay() === 6) out.setDate(out.getDate() + 1);
  }
  if (repeat === "weekly")
    out.setDate(
      out.getDate() +
        ((7 - out.getDay() + at.getDay()) % 7 || 7) -
        ((7 - out.getDay() + at.getDay()) % 7) +
        ((7 - out.getDay() + at.getDay()) % 7 === 0 ? 0 : 0),
    );
  if (repeat === "weekly") {
    // simplest correct roll: keep adding days until same weekday
    while (out.getDay() !== at.getDay()) out.setDate(out.getDate() + 1);
  }
  return out;
}

function tick() {
  const s = useApp.getState();
  if (!s.hydrated) return;
  const t = Date.now();
  for (const r of s.reminders) {
    if (r.status !== "pending") continue;
    const due = new Date(r.at).getTime() - r.leadMin * 60000;
    // Ignore reminders that fell due long ago (device was off) unless repeat rolls them forward anyway.
    if (due > t || t - due > 12 * 3600e3) continue;
    if (r.repeat !== "none") {
      s.updateReminder(r.id, { at: nextOccurrence(new Date(r.at), r.repeat).toISOString() });
    } else {
      s.updateReminder(r.id, { status: "fired" });
    }
    s.pushInbox({ title: r.title, body: "Reminder is due now.", reminderId: r.id });
    if (typeof Notification !== "undefined" && Notification.permission === "granted") {
      try {
        new Notification(r.title, { body: "Panjika reminder", tag: r.id });
      } catch {
        /* some browsers require a service worker; inbox still shows it */
      }
    }
  }
}

export function startReminderWatcher() {
  if (timer) return;
  tick();
  timer = setInterval(tick, 30_000);
}

import type { CalEvent } from "./types";

const fmt = (iso: string) =>
  new Date(iso)
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
const esc = (s: string) =>
  s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");

export function toICS(events: CalEvent[]) {
  const rr: Record<string, string> = {
    daily: "FREQ=DAILY",
    weekdays: "FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR",
    weekly: "FREQ=WEEKLY",
  };
  const body = events
    .map((e) =>
      [
        "BEGIN:VEVENT",
        `UID:${e.id}@panjika`,
        `DTSTAMP:${fmt(e.updatedAt)}`,
        `DTSTART:${fmt(e.start)}`,
        `DTEND:${fmt(e.end)}`,
        `SUMMARY:${esc(e.title)}`,
        e.notes ? `DESCRIPTION:${esc(e.notes)}` : "",
        e.repeat !== "none" ? `RRULE:${rr[e.repeat]}` : "",
        "END:VEVENT",
      ]
        .filter(Boolean)
        .join("\r\n"),
    )
    .join("\r\n");
  return `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Panjika//Community//EN\r\n${body}\r\nEND:VCALENDAR`;
}

function parseDate(v: string) {
  const m = v.match(/(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?/);
  if (!m) return null;
  const [, y, mo, d, h = "00", mi = "00", s = "00", z] = m;
  if (!y || !mo || !d) return null;
  return z
    ? new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi, +s))
    : new Date(+y, +mo - 1, +d, +h, +mi, +s);
}

export function fromICS(text: string): Omit<CalEvent, "id" | "createdAt" | "updatedAt">[] {
  const unfolded = text.replace(/\r?\n[ \t]/g, "");
  const out: Omit<CalEvent, "id" | "createdAt" | "updatedAt">[] = [];
  for (const block of unfolded.split("BEGIN:VEVENT").slice(1)) {
    const get = (k: string) => block.match(new RegExp(`^${k}[^:\\n]*:(.*)$`, "m"))?.[1]?.trim();
    const s = parseDate(get("DTSTART") ?? "");
    if (!s) continue;
    const e = parseDate(get("DTEND") ?? "") ?? new Date(s.getTime() + 36e5);
    const rr = get("RRULE") ?? "";
    out.push({
      title: (get("SUMMARY") ?? "Imported event").replace(/\\,/g, ",").replace(/\\n/g, " "),
      start: s.toISOString(),
      end: e.toISOString(),
      kind: "event",
      repeat: rr.includes("BYDAY=MO,TU,WE,TH,FR")
        ? "weekdays"
        : rr.includes("DAILY")
          ? "daily"
          : rr.includes("WEEKLY")
            ? "weekly"
            : "none",
      notes: (get("DESCRIPTION") ?? "").replace(/\\n/g, "\n"),
      source: "ics",
    });
  }
  return out;
}

export function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

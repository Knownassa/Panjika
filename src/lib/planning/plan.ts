// The planning engine other apps use. It is pure: it takes times and lengths,
// returns proposed blocks, and keeps nothing. It never sees titles or names, and
// it works from the caller's UTC offset, not from this machine's clock.

export interface Span {
  start: number; // epoch ms
  end: number;
}

export interface PlanTask {
  /** The caller's own short reference. Panjika only hands it back. */
  ref: string;
  minutes: number;
  due?: number; // epoch ms
}

export interface PlanInput {
  now: number;
  utcOffsetMinutes: number;
  /** Minutes of the local day in which work may be placed. */
  dayStart: number;
  dayEnd: number;
  /** Look from this time of day first, then from dayStart. */
  preferredFrom: number;
  horizonDays: number;
  maxBlockMinutes: number;
  /** Local days (YYYY-MM-DD) to leave empty, such as exam days. */
  skipDays: string[];
  busy: Span[];
  tasks: PlanTask[];
}

export interface PlanResult {
  blocks: { ref: string; start: number; end: number }[];
  /** Work that found no free time before it was due. */
  unplaced: { ref: string; minutes: number }[];
}

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const STEP = 15 * MINUTE;

/** Splits a length into even parts no longer than `max`, in quarter hours. */
export function chunks(minutes: number, max: number): number[] {
  const count = Math.ceil(minutes / max);
  const quarters = Math.ceil(minutes / 15);
  return Array.from(
    { length: count },
    (_, i) => (Math.floor(quarters / count) + (i < quarters % count ? 1 : 0)) * 15,
  );
}

export function plan(input: PlanInput): PlanResult {
  const offset = input.utcOffsetMinutes * MINUTE;
  const firstMidnight = Math.floor((input.now + offset) / DAY) * DAY - offset;
  const skip = new Set(input.skipDays);
  const days = Array.from({ length: input.horizonDays }, (_, i) => firstMidnight + i * DAY).filter(
    (midnight) => !skip.has(new Date(midnight + offset).toISOString().slice(0, 10)),
  );
  const busy: Span[] = [...input.busy];
  const result: PlanResult = { blocks: [], unplaced: [] };

  /** The earliest free stretch of `length` ms inside one day that ends by `latest`. */
  const fit = (midnight: number, length: number, latest: number): Span | null => {
    const close = Math.min(midnight + input.dayEnd * MINUTE, latest);
    const taken = busy
      .filter((s) => s.end > midnight && s.start < midnight + DAY)
      .sort((a, b) => a.start - b.start);
    for (const from of [input.preferredFrom, input.dayStart]) {
      const open = midnight + Math.max(from, input.dayStart) * MINUTE;
      let start = Math.ceil(Math.max(open, input.now) / STEP) * STEP;
      for (const span of taken) {
        if (span.start < start + length && start < span.end) {
          start = Math.ceil(span.end / STEP) * STEP;
        }
      }
      if (start + length <= close) return { start, end: start + length };
    }
    return null;
  };

  // Soonest deadline first; work with no deadline goes last, in the order given.
  const tasks = [...input.tasks].sort((a, b) => (a.due ?? Infinity) - (b.due ?? Infinity));
  for (const task of tasks) {
    const used = new Set<number>();
    let left = 0;
    for (const minutes of chunks(task.minutes, input.maxBlockMinutes)) {
      const length = minutes * MINUTE;
      const latest = task.due ?? Infinity;
      // A new day for each part where possible, so long work is spread out.
      const order = [...days.filter((d) => !used.has(d)), ...days.filter((d) => used.has(d))];
      let slot: Span | null = null;
      for (const day of order) {
        slot = fit(day, length, latest);
        if (slot) {
          used.add(day);
          break;
        }
      }
      if (!slot) {
        left += minutes;
        continue;
      }
      busy.push(slot);
      result.blocks.push({ ref: task.ref, ...slot });
    }
    if (left > 0) result.unplaced.push({ ref: task.ref, minutes: left });
  }
  result.blocks.sort((a, b) => a.start - b.start);
  return result;
}

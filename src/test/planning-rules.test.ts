import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { computeSuggestions } from "@/lib/assist";
import { expandEvents, findFreeSlot } from "@/lib/dates";
import { fromICS, toICS } from "@/lib/ics";
import { interpret, parseDay, parseTime, type ParseContext } from "@/lib/parser";
import { describeProposal } from "@/lib/proposals";
import type { CalEvent, Task } from "@/lib/types";

// A Wednesday morning, in the machine's own time zone, as the app reads it.
const NOW = new Date(2027, 2, 10, 9, 0);
const at = (day: number, hour: number, minute = 0) =>
  new Date(2027, 2, day, hour, minute).toISOString();

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});
afterEach(() => vi.useRealTimers());

const event = (
  id: string,
  start: string,
  end: string,
  extra: Partial<CalEvent> = {},
): CalEvent => ({
  id,
  title: id,
  start,
  end,
  kind: "event",
  repeat: "none",
  notes: "",
  source: "local",
  createdAt: start,
  updatedAt: start,
  ...extra,
});

const task = (id: string, extra: Partial<Task> = {}): Task => ({
  id,
  title: id,
  category: "study",
  priority: 2,
  status: "todo",
  notes: "",
  postponeCount: 0,
  source: "local",
  createdAt: at(1, 9),
  updatedAt: at(1, 9),
  ...extra,
});

const ctx = (extra: Partial<ParseContext> = {}): ParseContext => ({
  now: NOW,
  tasks: [],
  events: [],
  workStart: 9,
  workEnd: 18,
  defaultLeadMin: 10,
  ...extra,
});

describe("reading days and times", () => {
  it("finds the day and the hour someone means", () => {
    expect(parseDay("tomorrow", NOW)?.getDate()).toBe(11);
    expect(parseDay("on friday", NOW)?.getDate()).toBe(12);
    expect(parseDay("next wednesday", NOW)?.getDate()).toBe(17);
    expect(parseDay("sometime", NOW)).toBeNull();
    expect(parseTime("at 5")).toEqual({ h: 17, m: 0 });
    expect(parseTime("10:30 am")).toEqual({ h: 10, m: 30 });
    expect(parseTime("noon")).toEqual({ h: 12, m: 0 });
  });
});

describe("the assistant", () => {
  it("proposes a task and changes nothing itself", () => {
    const reply = interpret("Add task Review contract by Thursday", ctx());
    expect(reply.proposal).toMatchObject({
      type: "createTask",
      task: { title: "Review contract", due: at(11, 18) },
    });
  });

  it("blocks a free time and asks before guessing", () => {
    const busy = [event("class", at(11, 9), at(11, 11))];
    const reply = interpret("Schedule 90 minutes for reading tomorrow", ctx({ events: busy }));
    expect(reply.proposal).toMatchObject({
      type: "createEvent",
      event: { start: at(11, 11), end: at(11, 12, 30), kind: "focus" },
    });
    expect(interpret("purple elephants", ctx()).proposal).toBeUndefined();
  });
});

describe("free time and repeats", () => {
  it("skips what is busy and says when nothing fits", () => {
    const day = new Date(2027, 2, 11);
    const busy = [event("a", at(11, 9), at(11, 17, 30))];
    expect(findFreeSlot(day, 30, busy, 9, 18)).toEqual({
      start: at(11, 17, 30),
      end: at(11, 18),
    });
    expect(findFreeSlot(day, 60, busy, 9, 18)).toBeNull();
  });

  it("repeats weekday events on weekdays only", () => {
    const daily = event("standup", at(10, 10), at(10, 10, 15), { repeat: "weekdays" });
    const week = expandEvents([daily], new Date(2027, 2, 10), new Date(2027, 2, 17));
    expect(week.map((e) => new Date(e.start).getDate())).toEqual([10, 11, 12, 15, 16]);
  });
});

describe("calendar files", () => {
  it("keeps times, titles and repeats through export and import", () => {
    const original = event("Lab, room 2", at(12, 14), at(12, 16), { repeat: "weekly" });
    const [back] = fromICS(toICS([original]));
    expect(back).toMatchObject({
      title: "Lab, room 2",
      start: original.start,
      end: original.end,
      repeat: "weekly",
    });
  });
});

describe("warnings", () => {
  it("points out overdue work and clashes", () => {
    const found = computeSuggestions({
      tasks: [task("essay", { due: at(9, 18) })],
      events: [event("a", at(11, 9), at(11, 10)), event("b", at(11, 9, 30), at(11, 11))],
      reminders: [],
      mode: "balanced",
      dismissals: {},
      now: NOW,
    });
    expect(found.map((s) => s.kind)).toEqual(["overdue", "conflict"]);
  });
});

describe("proposal summary", () => {
  it("says what and when before anyone says yes", () => {
    expect(
      describeProposal({
        type: "createEvent",
        event: {
          title: "Study physics",
          start: at(10, 14),
          end: at(10, 15),
          kind: "focus",
          repeat: "none",
          notes: "",
        },
      }),
    ).toBe("“Study physics”, Today, 2 PM – 3 PM");
    expect(
      describeProposal({
        type: "createHabit",
        habit: { name: "Reading", days: [1, 3, 5], durationMin: 20, timeOfDay: "evening" },
      }),
    ).toBe("Habit “Reading”, Mon, Wed, Fri, 20 min");
  });
});

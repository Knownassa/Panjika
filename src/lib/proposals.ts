import { format } from "date-fns";

import { fmtRange, formatDayTime, relDay } from "./dates";
import type { Proposal } from "./types";

/** 0 is Sunday. 2023-01-01 was a Sunday. */
const weekday = (day: number) => format(new Date(2023, 0, 1 + day), "EEE");

/** One line saying what Apply will do, so nobody has to say yes blind. */
export function describeProposal(p: Proposal): string {
  switch (p.type) {
    case "createTask":
      return p.task.due
        ? `Task “${p.task.title}”, due ${formatDayTime(p.task.due)}`
        : `Task “${p.task.title}”, no due date`;
    case "createEvent":
      return `“${p.event.title}”, ${relDay(p.event.start)}, ${fmtRange(p.event.start, p.event.end)}`;
    case "createReminder":
      return `Reminder “${p.reminder.title}”, ${formatDayTime(p.reminder.at)}`;
    case "createHabit":
      return `Habit “${p.habit.name}”, ${p.habit.days.map(weekday).join(", ")}, ${p.habit.durationMin} min`;
    case "moveTask":
      return `New due time: ${formatDayTime(p.due)}`;
    case "splitTask":
      return `${p.blocks.length} focus block(s), first ${p.blocks[0] ? formatDayTime(p.blocks[0].start) : "none"}`;
  }
}

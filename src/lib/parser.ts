// Local command assistant. Deterministic, rule-based — it never claims to be a
// generative model. Every write is returned as a *proposal* that the user must
// confirm, except read-only questions which are answered directly.
import type { CalEvent, Category, Habit, Proposal, Task } from "./types";
import {
  addDays,
  expandEvents,
  findFreeSlot,
  fmtRange,
  formatDayTime,
  isSameDay,
  startOfDay,
} from "./dates";

export interface ParseContext {
  now: Date;
  tasks: Task[];
  events: CalEvent[];
  workStart: number;
  workEnd: number;
  defaultLeadMin: number;
  threadTask?: Task;
}

export interface AssistantReply {
  text: string;
  proposal?: Proposal;
  quickReplies?: string[];
}

const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const NUM: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  once: 1,
  twice: 2,
};

export function parseDay(text: string, now: Date): Date | null {
  const t = text.toLowerCase();
  if (/\btoday|tonight|this evening\b/.test(t)) return startOfDay(now);
  if (/\btomorrow\b/.test(t)) return startOfDay(addDays(now, 1));
  if (/\bnext week\b/.test(t)) return startOfDay(addDays(now, 7 - now.getDay() + 1));
  const m = t.match(/\b(?:next |on |this )?(sun|mon|tue|tues|wed|thu|thur|thurs|fri|sat)[a-z]*\b/);
  if (m?.[1]) {
    const idx = DAYS.findIndex((d) => d.startsWith(m[1]!.slice(0, 3)));
    let diff = (idx - now.getDay() + 7) % 7;
    if (diff === 0) diff = 7;
    return startOfDay(addDays(now, diff));
  }
  const iso = t.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  if (iso) return startOfDay(new Date(iso[1] + "T00:00"));
  return null;
}

export function parseTime(text: string): { h: number; m: number } | null {
  const t = text.toLowerCase();
  if (/\bnoon\b/.test(t)) return { h: 12, m: 0 };
  const m =
    t.match(/\bat (\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/) ||
    t.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/);
  if (!m) return null;
  let h = Number(m[1]);
  const min = Number(m[2] ?? 0);
  const ap = m[3];
  if (h > 23 || min > 59) return null;
  if (ap === "pm" && h < 12) h += 12;
  if (ap === "am" && h === 12) h = 0;
  if (!ap && h >= 1 && h <= 7) h += 12; // "at 5" most likely means 5 PM
  return { h, m: min };
}

function parseDuration(text: string): number | null {
  const t = text.toLowerCase();
  const m = t.match(/(\d+(?:\.\d+)?)\s*(minutes?|mins?|m\b|hours?|hrs?|h\b)/);
  if (m?.[1] && m[2]) return Math.round(Number(m[1]) * (m[2].startsWith("h") ? 60 : 1));
  if (/half an hour/.test(t)) return 30;
  if (/an hour/.test(t)) return 60;
  return null;
}

export function guessCategory(text: string): Category {
  const t = text.toLowerCase();
  if (/design|figma|mockup|ui\b|logo|homepage|wireframe/.test(t)) return "design";
  if (/code|bug|deploy|api|refactor|develop|pr\b|review pr|build/.test(t)) return "dev";
  if (/study|exam|read|homework|lecture|essay|course/.test(t)) return "study";
  if (/meet|call|sync|standup|1:1|interview/.test(t)) return "meeting";
  if (/buy|pick up|groceries|bank|post office|pharmacy|errand|invoice|pay/.test(t)) return "errand";
  return "personal";
}

const clean = (s: string) => s.replace(/\s+/g, " ").replace(/^[\s,.-]+|[\s,.?!-]+$/g, "");
const stripWhen = (s: string) =>
  clean(
    s
      .replace(
        /\b(today|tonight|tomorrow|next week|(next |on |this )?(sun|mon|tue|wed|thu|fri|sat)[a-z]*)\b/gi,
        "",
      )
      .replace(/\bat \d{1,2}(:\d{2})?\s*(am|pm)?\b/gi, "")
      .replace(/\b\d{1,2}(:\d{2})?\s*(am|pm)\b/gi, "")
      .replace(/\b(by|on|at|for)\s*$/gi, ""),
  );

function at(day: Date, time: { h: number; m: number }) {
  const d = new Date(day);
  d.setHours(time.h, time.m, 0, 0);
  return d;
}

function findTask(text: string, tasks: Task[]): Task[] {
  const open = tasks.filter((t) => t.status !== "done");
  const t = text.toLowerCase();
  const cat = (["design", "dev", "study", "meeting", "errand"] as Category[]).find((c) =>
    t.includes(c === "dev" ? "develop" : c),
  );
  const words = t
    .split(/\W+/)
    .filter(
      (w) =>
        w.length > 3 &&
        ![
          "move",
          "task",
          "tomorrow",
          "couldn",
          "finish",
          "push",
          "reschedule",
          "that",
          "this",
          "with",
        ].includes(w),
    );
  const byWord = open.filter((x) => words.some((w) => x.title.toLowerCase().includes(w)));
  if (byWord.length) return byWord;
  if (cat) return open.filter((x) => x.category === cat);
  return [];
}

export function interpret(input: string, ctx: ParseContext): AssistantReply {
  const text = input.trim();
  const t = text.toLowerCase();
  const { now } = ctx;

  // --- Read-only: schedule questions
  if (/what('?s| is)? (on )?(my )?(schedule|agenda|calendar|plan)|what do i have|my day/.test(t)) {
    const day = parseDay(t, now) ?? startOfDay(now);
    const evs = expandEvents(ctx.events, day, addDays(day, 1));
    const due = ctx.tasks.filter(
      (x) => x.status !== "done" && x.due && isSameDay(new Date(x.due), day),
    );
    const label = isSameDay(day, now)
      ? "today"
      : formatDayTime(day.toISOString()).replace(/ 12 AM$/, "");
    if (!evs.length && !due.length)
      return {
        text: `Nothing is scheduled ${label}. It's an open day — want me to block focus time for something?`,
        quickReplies: ["Show my tasks", "Schedule 60 minutes of focus tomorrow"],
      };
    const lines = [
      ...evs.map(
        (e) =>
          `• ${fmtRange(e.start, e.end)} — ${e.title}${e.kind === "focus" ? " (focus block)" : ""}`,
      ),
      ...due.map((x) => `• Due: ${x.title}`),
    ];
    return { text: `Here's ${label}:\n${lines.join("\n")}` };
  }

  if (/^(show|list) (my )?tasks|what('?s| is) (on )?my (to-?do|task)/.test(t)) {
    const open = ctx.tasks
      .filter((x) => x.status !== "done")
      .sort((a, b) => a.priority - b.priority)
      .slice(0, 6);
    if (!open.length)
      return { text: "Your task list is clear. Tell me what's next and I'll capture it." };
    return {
      text:
        "Your top open tasks:\n" +
        open.map((x) => `• ${x.title}${x.due ? ` — due ${formatDayTime(x.due)}` : ""}`).join("\n"),
    };
  }

  // --- Reminders
  if (/^remind me|set (a )?reminder/.test(t)) {
    const day = parseDay(t, now);
    const time = parseTime(t);
    const what = clean(
      stripWhen(
        text.replace(/^(please )?(remind me|set (a )?reminder)( to| about| for)?/i, ""),
      ).replace(/^to\s+/i, ""),
    );
    if (!what) return { text: "What should I remind you about?", quickReplies: [] };
    if (!time && !day)
      return {
        text: `When should I remind you to ${what}?`,
        quickReplies: [`Remind me today at 5pm to ${what}`, `Remind me tomorrow at 9am to ${what}`],
      };
    const when = at(day ?? startOfDay(now), time ?? { h: 9, m: 0 });
    if (when < now) when.setDate(when.getDate() + 1);
    return {
      text: `I'll set a reminder — please confirm.`,
      proposal: {
        type: "createReminder",
        reminder: {
          title: cap(what),
          at: when.toISOString(),
          leadMin: 0,
          repeat: "none",
          taskId: ctx.threadTask?.id,
        },
      },
    };
  }

  // --- Habits
  if (/habit/.test(t) && /(create|start|build|add|new)/.test(t)) {
    const nameM = text.match(/(?:a |an )?([\w\s]+?) habit/i);
    const name = cap(
      clean((nameM?.[1] ?? "New").replace(/^(create|start|build|add|new)\s+(a |an )?/i, "")),
    );
    const countM = t.match(
      /(one|two|three|four|five|six|seven|once|twice|\d) (?:times |evenings |mornings |days |nights )?(?:a|per) week/,
    );
    const countWord = countM?.[1] ?? "";
    const n = countM ? (NUM[countWord] ?? Number(countWord)) : /daily|every day/.test(t) ? 7 : 3;
    const presets: Record<number, number[]> = {
      1: [3],
      2: [2, 4],
      3: [1, 3, 5],
      4: [1, 2, 4, 5],
      5: [1, 2, 3, 4, 5],
      6: [1, 2, 3, 4, 5, 6],
      7: [0, 1, 2, 3, 4, 5, 6],
    };
    const tod: Habit["timeOfDay"] = /evening|night/.test(t)
      ? "evening"
      : /morning/.test(t)
        ? "morning"
        : /afternoon/.test(t)
          ? "afternoon"
          : "any";
    const dur = parseDuration(t) ?? 20;
    return {
      text: `Here's a gentle starting point. You can change the days later.`,
      proposal: {
        type: "createHabit",
        habit: {
          name,
          days: presets[Math.min(7, Math.max(1, n))] ?? [1, 3, 5],
          durationMin: dur,
          timeOfDay: tod,
        },
      },
    };
  }

  // --- Move / postpone a task
  if (/(move|push|postpone|reschedule|couldn'?t finish|didn'?t finish|delay)/.test(t)) {
    const candidates = ctx.threadTask ? [ctx.threadTask] : findTask(t, ctx.tasks);
    const day =
      parseDay(t, now) ??
      (/(couldn'?t|didn'?t) finish/.test(t) ? startOfDay(addDays(now, 1)) : null);
    if (!candidates.length) {
      const open = ctx.tasks.filter((x) => x.status !== "done").slice(0, 3);
      return {
        text: "Which task do you mean? I couldn't match it confidently.",
        quickReplies: open.map((x) => `Move “${x.title}” to tomorrow`),
      };
    }
    if (candidates.length > 1)
      return {
        text: `I found ${candidates.length} matching tasks. Which one should move?`,
        quickReplies: candidates
          .slice(0, 4)
          .map(
            (x) =>
              `Move “${x.title}” to ${day ? (isSameDay(day, addDays(now, 1)) ? "tomorrow" : "friday") : "tomorrow"}`,
          ),
      };
    const task = candidates[0]!;
    if (!day)
      return {
        text: `When should “${task.title}” move to?`,
        quickReplies: [`Move “${task.title}” to tomorrow`, `Move “${task.title}” to next week`],
      };
    const prev = task.due ? new Date(task.due) : null;
    const time =
      parseTime(t) ??
      (prev ? { h: prev.getHours(), m: prev.getMinutes() } : { h: ctx.workEnd, m: 0 });
    const due = at(day, time);
    const blocks = ctx.events.filter((e) => e.taskId === task.id).length;
    const ext = task.externalRef
      ? ` Note: this only changes your personal plan — “${task.externalRef}” keeps its original due date in the source tool.`
      : "";
    return {
      text: `No problem — that happens. I'll move it and keep the history so you can undo.${blocks ? ` Its ${blocks} focus block(s) will shift by the same amount.` : ""}${ext}`,
      proposal: {
        type: "moveTask",
        taskId: task.id,
        due: due.toISOString(),
        moveBlocks: blocks > 0,
      },
    };
  }

  // --- Split large task (task thread only or explicit)
  if (/split|break (it|this) (up|down)|plan (the )?remaining/.test(t)) {
    const task = ctx.threadTask ?? findTask(t, ctx.tasks)[0];
    if (!task) return { text: "Which task should I split into focus blocks?" };
    return splitProposal(task, ctx);
  }

  // --- Schedule time block
  if (/^(schedule|block|book|plan|reserve)/.test(t)) {
    const dur = parseDuration(t) ?? 60;
    const day = parseDay(t, now) ?? startOfDay(now);
    const time = parseTime(t);
    let title = clean(
      stripWhen(
        text
          .replace(/^(schedule|block|book|plan|reserve)\s*/i, "")
          .replace(/(\d+(?:\.\d+)?)\s*(minutes?|mins?|hours?|hrs?|h)\b|half an hour|an hour/gi, ""),
      ),
    ).replace(/^(of |for |to )?(work on |working on |focus on )?/i, "");
    if (!title || /^(time|focus)$/i.test(title)) title = ctx.threadTask?.title ?? "Focus time";
    const busy = expandEvents(ctx.events, day, addDays(day, 1));
    let slot: { start: string; end: string } | null;
    if (time) {
      const s = at(day, time);
      slot = { start: s.toISOString(), end: new Date(s.getTime() + dur * 60000).toISOString() };
    } else slot = findFreeSlot(day, dur, busy, ctx.workStart, ctx.workEnd);
    if (!slot)
      return {
        text: `I couldn't find a free ${dur}-minute window during your work hours that day. Try another day or give me a time.`,
        quickReplies: [`Schedule ${dur} minutes for ${title} tomorrow`],
      };
    const conflict = busy.find(
      (b) => new Date(b.start) < new Date(slot!.end) && new Date(slot!.start) < new Date(b.end),
    );
    const related = ctx.threadTask ?? findTask(title, ctx.tasks)[0];
    return {
      text: `${time ? "" : "I found a free window. "}${conflict ? `Heads up: this overlaps “${conflict.title}”. ` : ""}Confirm to add it to your calendar as a personal focus block.`,
      proposal: {
        type: "createEvent",
        event: {
          title: cap(title),
          start: slot.start,
          end: slot.end,
          kind: "focus",
          taskId: related?.id,
          repeat: "none",
          notes: "",
        },
      },
    };
  }

  // --- Create task
  if (/^(add|create|new)( a)? (task|todo|to-do)|^todo:|^i need to|^task:/.test(t)) {
    const raw = text.replace(
      /^(add|create|new)( a)? (task|todo|to-do)( to)?:?|^todo:|^task:|^i need to/i,
      "",
    );
    const day = parseDay(raw, now);
    const time = parseTime(raw);
    const title = cap(stripWhen(raw.replace(/\bby\b/gi, " ")));
    if (!title) return { text: "What's the task?" };
    const due = day ? at(day, time ?? { h: ctx.workEnd, m: 0 }).toISOString() : undefined;
    const est = parseDuration(raw) ?? undefined;
    return {
      text: "I'll add this task — confirm or edit it after.",
      proposal: {
        type: "createTask",
        task: {
          title,
          due,
          category: guessCategory(title),
          estimateMin: est,
          priority: /urgent|asap|important/.test(t) ? 1 : 2,
        },
      },
    };
  }

  if (/^(hi|hello|hey)\b/.test(t))
    return {
      text: "Hi. Tell me what's on your mind — a task, a reminder, or a change of plans.",
      quickReplies: EXAMPLES.slice(0, 3),
    };

  // Ambiguous: ask for clarification rather than guessing.
  return {
    text: "I'm not sure what you'd like me to do with that. Should I turn it into one of these?",
    quickReplies: [
      `Add task ${clean(text)}`,
      `Remind me tomorrow at 9am to ${clean(text)}`,
      `Schedule 60 minutes for ${clean(text)} tomorrow`,
    ],
  };
}

export function splitProposal(task: Task, ctx: ParseContext): AssistantReply {
  const total = task.estimateMin ?? 180;
  const reserved = ctx.events
    .filter((e) => e.taskId === task.id)
    .reduce((a, e) => a + (new Date(e.end).getTime() - new Date(e.start).getTime()) / 60000, 0);
  const remaining = Math.max(0, total - reserved);
  if (remaining < 30)
    return {
      text: `“${task.title}” already has enough time reserved (${Math.round(reserved)} of ${total} min).`,
    };
  const blockLen = remaining > 120 ? 90 : remaining;
  const blocks: { start: string; end: string }[] = [];
  let left = remaining;
  let busy = [...ctx.events];
  for (let i = 0; i < 14 && left > 0; i++) {
    const day = addDays(startOfDay(ctx.now), i);
    if (task.due && day > new Date(task.due)) break;
    const len = Math.min(blockLen, left);
    const slot = findFreeSlot(
      day,
      len,
      expandEvents(busy, day, addDays(day, 1)),
      ctx.workStart,
      ctx.workEnd,
    );
    if (slot) {
      blocks.push(slot);
      busy = [...busy, { ...slot, id: "tmp", repeat: "none" } as CalEvent];
      left -= len;
    }
  }
  if (!blocks.length)
    return {
      text: "I couldn't find free time before the deadline. Consider moving the due date or shortening the estimate.",
    };
  return {
    text: `About ${remaining} minutes remain. I can reserve ${blocks.length} block(s):\n${blocks.map((b) => `• ${formatDayTime(b.start)} (${Math.round((new Date(b.end).getTime() - new Date(b.start).getTime()) / 60000)} min)`).join("\n")}${left > 0 ? `\n${left} min still won't fit before the deadline.` : ""}`,
    proposal: { type: "splitTask", taskId: task.id, blocks },
  };
}

const cap = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

export const EXAMPLES = [
  "Remind me tomorrow at 5 to send invoice",
  "Schedule 90 minutes to work on homepage Friday",
  "What is on my schedule?",
  "Create a reading habit three evenings a week",
  "Add task Review contract by Thursday",
];

/** Contextual tips per task category, shown in each task's conversation. */
export const CATEGORY_TIPS: Record<Category, string[]> = {
  design: [
    "Split it into blocks",
    "Schedule 90 minutes for this tomorrow",
    "Remind me tomorrow at 10am to share drafts for feedback",
  ],
  dev: [
    "Split it into blocks",
    "Schedule 2 hours for this tomorrow morning at 9am",
    "Remind me tomorrow at 4pm to open a PR",
  ],
  study: [
    "Split it into blocks",
    "Schedule 45 minutes for this tomorrow",
    "Remind me tomorrow at 8pm to review notes",
  ],
  meeting: ["Schedule 30 minutes for prep tomorrow", "Remind me tomorrow at 9am to send agenda"],
  errand: ["Remind me tomorrow at 12pm to do this", "Move it to next week"],
  personal: ["Schedule 30 minutes for this tomorrow", "Move it to tomorrow"],
};

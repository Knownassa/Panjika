// Sample data so the app can be explored before any real planning happens.
// Every record carries demo: true so "Remove demo data" can clear exactly these.
// Built lazily on user action — never at module scope.
import type { Activity, CalEvent, Habit, InboxItem, Message, Note, Reminder, Task } from "./types";
import { addDays, startOfDay } from "./dates";
import { uid } from "./store";

const at = (day: Date, h: number, m = 0) => {
  const d = new Date(day);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
};

export function buildDemoData(): {
  tasks: Task[];
  events: CalEvent[];
  reminders: Reminder[];
  habits: Habit[];
  notes: Note[];
  messages: Message[];
  activity: Activity[];
  inbox: InboxItem[];
} {
  const now = new Date();
  const today = startOfDay(now);
  const t1 = uid(),
    t2 = uid(),
    t3 = uid(),
    t4 = uid(),
    t5 = uid(),
    t6 = uid();
  const mk = (o: Partial<Task> & { id: string; title: string }): Task => ({
    category: "personal",
    priority: 2,
    status: "todo",
    notes: "",
    postponeCount: 0,
    source: "demo",
    demo: true,
    createdAt: at(addDays(today, -2), 9),
    updatedAt: at(addDays(today, -1), 9),
    ...o,
  });
  const tasks: Task[] = [
    mk({
      id: t1,
      title: "Finish homepage mockups",
      category: "design",
      priority: 1,
      due: at(addDays(today, 1), 18),
      estimateMin: 120,
      notes: "Cover + 3 key sections. Feedback due Friday.",
    }),
    mk({
      id: t2,
      title: "Fix flaky checkout test",
      category: "dev",
      priority: 2,
      due: at(addDays(today, -1), 17),
      estimateMin: 60,
      notes: "Fails ~1 in 5 runs on CI.",
    }),
    mk({
      id: t3,
      title: "Send October invoice",
      category: "errand",
      priority: 1,
      due: at(today, 17),
      estimateMin: 15,
    }),
    mk({
      id: t4,
      title: "Prepare Q4 planning deck",
      category: "meeting",
      priority: 2,
      due: at(addDays(today, 4), 15),
      estimateMin: 90,
      externalRef: "Jira PROJ-241",
    }),
    mk({
      id: t5,
      title: "Read 30 pages of “Deep Work”",
      category: "personal",
      priority: 3,
      status: "done",
      due: at(addDays(today, -1), 21),
    }),
    mk({
      id: t6,
      title: "Buy groceries",
      category: "errand",
      priority: 3,
      due: at(today, 19),
      estimateMin: 30,
    }),
  ];

  const ev = (
    o: Partial<CalEvent> & { id: string; title: string; start: string; end: string },
  ): CalEvent => ({
    kind: "event",
    repeat: "none",
    notes: "",
    source: "demo",
    demo: true,
    createdAt: at(addDays(today, -3), 9),
    updatedAt: at(addDays(today, -3), 9),
    ...o,
  });
  const events: CalEvent[] = [
    ev({
      id: uid(),
      title: "Standup",
      start: at(today, 9, 30),
      end: at(today, 9, 45),
      repeat: "weekdays",
    }),
    ev({
      id: uid(),
      title: "Focus: homepage mockups",
      start: at(today, 10),
      end: at(today, 12),
      kind: "focus",
      taskId: t1,
    }),
    ev({ id: uid(), title: "Design review", start: at(today, 15), end: at(today, 16) }),
    ev({ id: uid(), title: "1:1 with Sam", start: at(today, 15, 30), end: at(today, 16, 15) }),
    ev({
      id: uid(),
      title: "Focus: planning deck",
      start: at(addDays(today, 1), 14),
      end: at(addDays(today, 1), 15, 30),
      kind: "focus",
      taskId: t4,
    }),
    ev({
      id: uid(),
      title: "Dentist",
      start: at(addDays(today, 2), 11),
      end: at(addDays(today, 2), 12),
    }),
    ev({
      id: uid(),
      title: "Team dinner",
      start: at(addDays(today, 2), 19),
      end: at(addDays(today, 2), 21),
    }),
  ];

  const reminders: Reminder[] = [
    {
      id: uid(),
      title: "Call the pharmacy",
      at: at(today, 17, 30),
      leadMin: 10,
      repeat: "none",
      status: "pending",
      snoozeCount: 0,
      source: "demo",
      demo: true,
      createdAt: at(addDays(today, -1), 9),
    },
    {
      id: uid(),
      title: "Water the plants",
      at: at(addDays(today, 1), 8),
      leadMin: 0,
      repeat: "none",
      status: "pending",
      snoozeCount: 3,
      source: "demo",
      demo: true,
      createdAt: at(addDays(today, -4), 9),
    },
    {
      id: uid(),
      title: "Submit timesheet",
      at: at(addDays(today, -2), 18),
      leadMin: 0,
      repeat: "none",
      status: "fired",
      snoozeCount: 0,
      source: "demo",
      demo: true,
      createdAt: at(addDays(today, -9), 9),
    },
  ];

  const week = (days: number[]) => days.map((d) => addDays(today, -d).toISOString().slice(0, 10));
  const habits: Habit[] = [
    {
      id: uid(),
      name: "Read",
      days: [1, 3, 5],
      durationMin: 30,
      timeOfDay: "evening",
      completions: week([2, 4]),
      demo: true,
      createdAt: at(addDays(today, -14), 9),
    },
    {
      id: uid(),
      name: "Morning stretch",
      days: [1, 2, 3, 4, 5],
      durationMin: 10,
      timeOfDay: "morning",
      completions: week([0, 1]),
      demo: true,
      createdAt: at(addDays(today, -21), 9),
    },
  ];

  const notes: Note[] = [
    {
      id: uid(),
      title: "Homepage — open questions",
      body: "• Keep hero copy under 12 words?\n• Do we need pricing on the page at all?\n• Ask Mara about the illustration style.",
      taskId: t1,
      demo: true,
      createdAt: at(addDays(today, -2), 10),
      updatedAt: at(addDays(today, -1), 16),
    },
    {
      id: uid(),
      title: "Questions for the accountant",
      body: "• Deadline for the quarterly filing\n• Can software subscriptions be grouped?",
      demo: true,
      createdAt: at(addDays(today, -5), 9),
      updatedAt: at(addDays(today, -5), 9),
    },
  ];

  const messages: Message[] = [
    {
      id: uid(),
      threadId: "main",
      role: "user",
      text: "I didn't finish the checkout test yesterday",
      createdAt: at(today, 9, 12),
      demo: true,
    },
    {
      id: uid(),
      threadId: "main",
      role: "assistant",
      text: "No problem — that happens. I'll move “Fix flaky checkout test” to today 5 PM and keep the history so you can undo.",
      createdAt: at(today, 9, 12),
      proposal: { type: "moveTask", taskId: t2, due: at(today, 17), moveBlocks: false },
      proposalState: "applied",
      demo: true,
    },
    {
      id: uid(),
      threadId: "main",
      role: "assistant",
      text: "Moved it. Anything else on your mind?",
      createdAt: at(today, 9, 13),
      quickReplies: ["What's on my schedule?", "Show my tasks"],
      demo: true,
    },
  ];

  const activity: Activity[] = [
    {
      id: uid(),
      at: at(today, 9, 13),
      entity: "task",
      entityId: t2,
      title: "Fix flaky checkout test",
      action: "moved",
      field: "due",
      from: at(addDays(today, -1), 17),
      to: at(today, 17),
      actor: "demo",
      revertible: true,
    },
    {
      id: uid(),
      at: at(today, 9, 12),
      entity: "task",
      entityId: t3,
      title: "Send October invoice",
      action: "created",
      actor: "demo",
    },
    {
      id: uid(),
      at: at(addDays(today, -1), 21),
      entity: "task",
      entityId: t5,
      title: "Read 30 pages of “Deep Work”",
      action: "completed",
      actor: "demo",
    },
  ];

  const inbox: InboxItem[] = [
    {
      id: uid(),
      title: "Water the plants",
      body: "You've snoozed this 3 times.",
      at: at(today, 8),
      read: false,
    },
  ];

  return { tasks, events, reminders, habits, notes, messages, activity, inbox };
}

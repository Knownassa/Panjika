// Core data model. Shaped for eventual cloud sync: every record has a stable id,
// timestamps, a `source` (where it came from) and a `demo` flag so sample data
// can never be confused with the user's real data.

export type Source = "local" | "assistant" | "demo" | "ics";
export type Category = "design" | "dev" | "study" | "meeting" | "errand" | "personal";
export type Priority = 1 | 2 | 3; // 1 = high
export type TaskStatus = "todo" | "doing" | "done";

export interface Task {
  id: string;
  title: string;
  category: Category;
  priority: Priority;
  status: TaskStatus;
  due?: string; // ISO
  estimateMin?: number;
  project?: string;
  /** External source label (e.g. "Jira PROJ-12") — demo only until integrations exist. */
  externalRef?: string;
  notes: string;
  postponeCount: number;
  source: Source;
  demo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type Repeat = "none" | "daily" | "weekdays" | "weekly";

export interface CalEvent {
  id: string;
  title: string;
  start: string;
  end: string;
  kind: "event" | "focus";
  taskId?: string;
  repeat: Repeat;
  notes: string;
  source: Source;
  demo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Reminder {
  id: string;
  title: string;
  at: string;
  leadMin: number;
  repeat: Repeat;
  status: "pending" | "fired" | "done";
  snoozeCount: number;
  taskId?: string;
  source: Source;
  demo?: boolean;
  createdAt: string;
}

export interface Habit {
  id: string;
  name: string;
  days: number[]; // 0=Sun..6=Sat
  durationMin: number;
  timeOfDay: "morning" | "afternoon" | "evening" | "any";
  completions: string[]; // yyyy-MM-dd
  archived?: boolean;
  demo?: boolean;
  createdAt: string;
}

export interface Note {
  id: string;
  title: string;
  body: string;
  taskId?: string;
  eventId?: string;
  demo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type Proposal =
  | { type: "createTask"; task: Partial<Task> & { title: string } }
  | { type: "createEvent"; event: Omit<CalEvent, "id" | "createdAt" | "updatedAt" | "source"> }
  | {
      type: "createReminder";
      reminder: { title: string; at: string; leadMin: number; repeat: Repeat; taskId?: string };
    }
  | {
      type: "createHabit";
      habit: { name: string; days: number[]; durationMin: number; timeOfDay: Habit["timeOfDay"] };
    }
  | { type: "moveTask"; taskId: string; due: string; moveBlocks: boolean }
  | { type: "splitTask"; taskId: string; blocks: { start: string; end: string }[] };

export interface Message {
  id: string;
  threadId: string; // "main" or a task id
  role: "user" | "assistant";
  text: string;
  createdAt: string;
  proposal?: Proposal;
  proposalState?: "proposed" | "applied" | "dismissed";
  quickReplies?: string[];
  demo?: boolean;
}

export interface Activity {
  id: string;
  at: string;
  entity: "task" | "event" | "reminder" | "habit" | "note";
  entityId: string;
  title: string;
  action: "created" | "updated" | "deleted" | "completed" | "moved" | "reverted";
  field?: string;
  from?: string;
  to?: string;
  actor: "you" | "assistant" | "demo";
  revertible?: boolean;
  reverted?: boolean;
}

export interface InboxItem {
  id: string;
  title: string;
  body: string;
  at: string;
  read: boolean;
  reminderId?: string;
}

export type AssistMode = "quiet" | "balanced" | "active";
export type WidgetId = "timeline" | "priorities" | "reminder" | "habits" | "attention" | "capture";

export interface Settings {
  onboarded: boolean;
  name: string;
  role: "student" | "designer" | "developer" | "freelancer" | "professional" | "personal";
  timezone: string;
  workStart: number; // hour
  workEnd: number;
  mode: AssistMode;
  quietStart: number;
  quietEnd: number;
  browserNotifs: boolean;
  defaultLeadMin: number;
  aiUseNotes: boolean;
  aiUseTasks: boolean;
  approveExternal: boolean;
  theme: "light" | "dark" | "system";
  motionIntensity: "full" | "subtle" | "off";
  widgets: { id: WidgetId; visible: boolean }[];
  goals: string[];
  demo: boolean;
}

export interface Dismissal {
  until?: number;
  never?: boolean;
}

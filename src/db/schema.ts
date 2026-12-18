import {
  pgTable,
  pgEnum,
  varchar,
  text,
  timestamp,
  integer,
  boolean,
  jsonb,
  uuid,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

// Enums matching the existing types
export const sourceEnum = pgEnum("source", ["local", "assistant", "demo", "ics"]);
export const categoryEnum = pgEnum("category", [
  "design",
  "dev",
  "study",
  "meeting",
  "errand",
  "personal",
]);
export const taskStatusEnum = pgEnum("status", ["todo", "doing", "done"]);
export const repeatEnum = pgEnum("repeat", ["none", "daily", "weekdays", "weekly"]);
export const assistModeEnum = pgEnum("assist_mode", ["quiet", "balanced", "active"]);
export const widgetIdEnum = pgEnum("widget_id", [
  "timeline",
  "priorities",
  "reminder",
  "habits",
  "attention",
  "capture",
]);
export const roleEnum = pgEnum("role", [
  "student",
  "designer",
  "developer",
  "freelancer",
  "professional",
  "personal",
]);
export const themeEnum = pgEnum("theme", ["light", "dark", "system"]);

// Users table
export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 256 }),
  role: roleEnum("role").default("professional"),
  timezone: varchar("timezone", { length: 50 }),
  workStart: integer("work_start").default(9),
  workEnd: integer("work_end").default(18),
  mode: assistModeEnum("mode").default("balanced"),
  quietStart: integer("quiet_start").default(22),
  quietEnd: integer("quiet_end").default(7),
  browserNotifs: boolean("browser_notifs").default(false),
  defaultLeadMin: integer("default_lead_min").default(10),
  aiUseNotes: boolean("ai_use_notes").default(false),
  aiUseTasks: boolean("ai_use_tasks").default(true),
  approveExternal: boolean("approve_external").default(true),
  theme: themeEnum("theme").default("system"),
  widgets: jsonb("widgets").default("[]"),
  demo: boolean("demo").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Tasks table
export const tasks = pgTable("tasks", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: varchar("title", { length: 256 }).notNull(),
  category: categoryEnum("category").default("personal"),
  priority: integer("priority").default(2), // 1 = high
  status: taskStatusEnum("status").default("todo"),
  due: text("due"), // ISO timestamp
  estimateMin: integer("estimate_min"),
  project: varchar("project", { length: 128 }),
  externalRef: varchar("external_ref", { length: 64 }),
  notes: text("notes").notNull(),
  postponeCount: integer("postpone_count").default(0),
  source: sourceEnum("source").default("local"),
  demo: boolean("demo").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  userId: uuid("user_id").references(() => users.id),
});

// Events table
export const events = pgTable("events", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: varchar("title", { length: 256 }).notNull(),
  start: text("start").notNull(), // ISO timestamp
  end: text("end").notNull(), // ISO timestamp
  kind: varchar("kind", { length: 20 }).notNull(), // "event" | "focus"
  taskId: uuid("task_id").references(() => tasks.id),
  repeat: repeatEnum("repeat").default("none"),
  notes: text("notes"),
  source: sourceEnum("source").default("local"),
  demo: boolean("demo").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  userId: uuid("user_id").references(() => users.id),
});

// Reminders table
export const reminders = pgTable("reminders", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: varchar("title", { length: 256 }).notNull(),
  at: text("at").notNull(), // ISO timestamp
  leadMin: integer("lead_min").default(10),
  repeat: repeatEnum("repeat").default("none"),
  status: varchar("status", { length: 20 }).default("pending"), // "pending" | "fired" | "done"
  snoozeCount: integer("snooze_count").default(0),
  taskId: uuid("task_id").references(() => tasks.id),
  source: sourceEnum("source").default("local"),
  demo: boolean("demo").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Notes table
export const notes = pgTable("notes", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: varchar("title", { length: 256 }),
  body: text("body").notNull(),
  taskId: uuid("task_id").references(() => tasks.id),
  eventId: uuid("event_id").references(() => events.id),
  demo: boolean("demo").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Messages table
export const messages = pgTable("messages", {
  id: uuid("id").defaultRandom().primaryKey(),
  threadId: varchar("thread_id", { length: 128 }).notNull(), // "main" or a task id
  role: varchar("role", { length: 20 }).notNull(), // "user" | "assistant"
  text: text("text").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  proposal: jsonb("proposal"), // JSON proposal object
  proposalState: varchar("proposal_state", { length: 20 }), // "proposed" | "applied" | "dismissed"
  quickReplies: jsonb("quick_replies").default("[]"),
  demo: boolean("demo").default(false),
});

// Activity history table
export const activity = pgTable("activity", {
  id: uuid("id").defaultRandom().primaryKey(),
  at: text("at").notNull(), // ISO timestamp
  entity: varchar("entity", { length: 30 }).notNull(), // "task" | "event" | "reminder" | "habit" | "note"
  entityId: uuid("entity_id").notNull(),
  title: varchar("title", { length: 256 }).notNull(),
  action: varchar("action", { length: 20 }).notNull(), // "created" | "updated" | "deleted" | "completed" | "moved" | "reverted"
  field: varchar("field", { length: 64 }),
  from: text("from"),
  to: text("to"),
  actor: varchar("actor", { length: 30 }).notNull(), // "you" | "assistant" | "demo"
  revertible: boolean("revertible").default(false),
  reverted: boolean("reverted").default(false),
});

// Settings table (per-user)
export const userSettings = pgTable("user_settings", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .references(() => users.id)
    .notNull(),
  goals: jsonb("goals").default("[]"),
  defaultLeadMin: integer("default_lead_min").default(10),
  browserNotifs: boolean("browser_notifs").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

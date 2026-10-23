import { and, eq, sql } from "drizzle-orm";
import { getDb, type DrizzleDB } from "../db/client.server";
import { activity, events, tasks, users } from "../db/schema";
import type { Store as StoreType } from "../lib/store";

type UserRow = {
  id: string;
  name: string | null;
  role: ("personal" | "student" | "designer" | "developer" | "freelancer" | "professional") | null;
  timezone: string | null;
};

type TaskRow = {
  id: string;
  title: string;
  category: ("design" | "dev" | "study" | "meeting" | "errand" | "personal") | null;
  priority: number | null;
  status: ("todo" | "doing" | "done") | null;
  due: string | null;
  estimateMin: number | null;
  notes: string | null;
  userId: string | null;
};

type EventRow = {
  id: string;
  title: string;
  start: string;
  end: string;
  kind: string;
  taskId: string | null;
  notes: string | null;
  userId: string | null;
};

type ProposalSections = Array<{
  kind: "focus" | "task";
  id?: string;
  from?: string;
  to?: string;
  title?: string;
  notes?: string;
  category?: string;
  estimateMin?: number;
  durationMin?: number;
}>;

export type ApproveResult = {
  task?: Pick<
    TaskRow,
    "id" | "title" | "category" | "priority" | "status" | "due" | "estimateMin" | "notes" | "userId"
  >;
  event?: Pick<EventRow, "id" | "title" | "start" | "end" | "kind" | "taskId" | "notes" | "userId">;
  removedFocusBlocks: number;
  addedFocusBlocks: number;
  summary: string;
};

export type ServerEnv = {
  db: DrizzleDB;
  store: StoreType;
};

export type { StoreType as Store };

type MessageWithProposal =
  | {
      id: string;
      threadId: string;
      role: "user" | "assistant";
      text: string;
      proposal: { sections: ProposalSections } | null;
      proposalState: string | null;
      createdAt: Date;
      quickReplies: unknown[];
    }
  | undefined;

function firstAssistantProposal(messages: Array<MessageWithProposal>): MessageWithProposal {
  return (
    messages.find(
      (message) =>
        message?.role === "assistant" && message?.proposal && message?.proposalState === "proposed",
    ) ?? undefined
  );
}

export async function resolveDevelopmentUser(
  db: DrizzleDB,
): Promise<Pick<UserRow, "id" | "name" | "role" | "timezone">> {
  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      role: users.role,
      timezone: users.timezone,
    })
    .from(users)
    .where(sql`${users.demo} = false`)
    .limit(1);
  const user = rows[0];
  if (!user || !user.id) {
    throw new Error("no non-demo user found for development planning");
  }
  return {
    id: user.id,
    name: user.name ?? "",
    role: user.role ?? "professional",
    timezone: user.timezone ?? "UTC",
  };
}

export async function createPlanningTask(
  db: DrizzleDB,
  user: Pick<UserRow, "id">,
  payload: {
    title: string;
    category: string;
    priority: number;
    estimateMin: number;
    notes: string;
  },
): Promise<
  Pick<
    TaskRow,
    "id" | "title" | "category" | "priority" | "status" | "due" | "estimateMin" | "notes" | "userId"
  >
> {
  return db.transaction(async (tx) => {
    const [task] = await tx
      .insert(tasks)
      .values({
        title: payload.title,
        category: payload.category as
          "design" | "dev" | "study" | "meeting" | "errand" | "personal",
        priority: payload.priority,
        estimateMin: payload.estimateMin,
        notes: payload.notes,
        userId: user.id,
      })
      .returning();
    if (!task || !task.id) {
      throw new Error("failed to create planning task");
    }
    await tx.insert(activity).values({
      at: new Date().toISOString(),
      entity: "task",
      entityId: task.id,
      title: task.title ?? "",
      action: "created",
      actor: "assistant",
      revertible: true,
    });
    const mappedTask = task as unknown as InsertedTask;
    return toTaskRow(mappedTask);
  });
}

type InsertedEvent = {
  id: string;
  title: string;
  start: string;
  end: string;
  kind: string;
  taskId: string | null;
  notes: string | null;
  userId: string | null;
};
type InsertedTask = {
  id: string;
  title: string;
  category: "design" | "dev" | "study" | "meeting" | "errand" | "personal";
  priority: number;
  status: "todo" | "doing" | "done";
  due: string | null;
  estimateMin: number;
  notes: string;
  userId: string | null;
};
type InsertedEventDraft = {
  id: string;
  title: string;
  start: string;
  end: string;
  kind: string;
  taskId: string | null;
  notes: string | null;
  userId: string | null;
  source?: string;
  repeat?: string;
  demo?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
};

function toEventRow(
  event: InsertedEvent,
): Pick<EventRow, "id" | "title" | "start" | "end" | "kind" | "taskId" | "notes" | "userId"> {
  return {
    id: event.id,
    title: event.title,
    start: event.start,
    end: event.end,
    kind: event.kind,
    taskId: event.taskId,
    notes: event.notes,
    userId: event.userId,
  };
}

function toTaskRow(
  task: InsertedTask,
): Pick<
  TaskRow,
  "id" | "title" | "category" | "priority" | "status" | "due" | "estimateMin" | "notes" | "userId"
> {
  return {
    id: task.id,
    title: task.title,
    category: task.category,
    priority: task.priority,
    status: task.status,
    due: task.due,
    estimateMin: task.estimateMin,
    notes: task.notes,
    userId: task.userId,
  };
}

export async function createFocusBlock(
  db: DrizzleDB,
  user: Pick<UserRow, "id">,
  payload: {
    title: string;
    start: string;
    end: string;
    taskId?: string;
    notes?: string;
  },
): Promise<
  Pick<EventRow, "id" | "title" | "start" | "end" | "kind" | "taskId" | "notes" | "userId">
> {
  const [event] = await db
    .insert(events)
    .values({
      title: payload.title,
      start: payload.start,
      end: payload.end,
      kind: "focus",
      taskId: payload.taskId ?? null,
      notes: payload.notes ?? "",
      userId: user.id,
    })
    .returning();
  if (!event || !event.id) {
    throw new Error("failed to create focus block");
  }
  const mappedEvent = event as unknown as InsertedEvent;
  return toEventRow(mappedEvent);
}

export async function applyPlanningProposal(
  db: DrizzleDB,
  user: Pick<UserRow, "id">,
  proposal: {
    sections: ProposalSections;
    planNote?: string;
    parsedOk?: boolean;
    parseNote?: string;
  },
): Promise<ApproveResult> {
  const sections = proposal.sections;
  const removedFocusBlocks = 0;
  let addedFocusBlocks = 0;
  const taskIds: string[] = [];

  await db.transaction(async (tx) => {
    for (const section of sections) {
      if (section.kind === "task") {
        const [task] = await tx
          .insert(tasks)
          .values({
            title: section.title ?? "",
            category: (section.category ?? "personal") as
              "design" | "dev" | "study" | "meeting" | "errand" | "personal",
            priority: section.estimateMin ? 2 : 3,
            estimateMin: section.estimateMin ?? 0,
            notes: section.notes ?? "",
            userId: user.id,
          })
          .returning();
        if (task && task.id) {
          taskIds.push(task.id);
          await tx.insert(activity).values({
            at: new Date().toISOString(),
            entity: "task",
            entityId: task.id,
            title: task.title ?? "",
            action: "created",
            actor: "assistant",
            revertible: true,
          });
        }
      } else if (section.kind === "focus") {
        const [typedInserted] = (await tx
          .insert(events)
          .values({
            title: section.title ?? "Focus block",
            start: section.from ?? new Date().toISOString(),
            end: section.to ?? new Date().toISOString(),
            kind: "focus",
            taskId: section.id ?? null,
            notes: section.notes ?? "",
            userId: user.id,
          })
          .returning()) as InsertedEventDraft[];
        if (typedInserted?.id) {
          addedFocusBlocks += 1;
          await tx.insert(activity).values({
            at: new Date().toISOString(),
            entity: "event",
            entityId: typedInserted.id,
            title: typedInserted.title ?? "Focus block",
            action: "created",
            actor: "assistant",
            revertible: true,
          });
        }
      }
    }
  });

  return {
    task: taskIds[0]
      ? {
          id: taskIds[0],
          title: "",
          category: "personal",
          priority: 2,
          status: "todo",
          due: null,
          estimateMin: 0,
          notes: "",
          userId: user.id,
        }
      : undefined,
    event: undefined,
    removedFocusBlocks,
    addedFocusBlocks,
    summary: `Applied ${taskIds.length} task(s) and ${addedFocusBlocks} focus block(s).`,
  };
}

export async function findAvailableSlots(
  db: DrizzleDB,
  user: Pick<UserRow, "id">,
  start: string,
  end: string,
): Promise<Array<{ start: string; end: string }>> {
  const rows = await db
    .select({
      start: events.start,
      end: events.end,
    })
    .from(events)
    .where(
      sql`${events.userId} = ${user.id} AND ${events.kind} = 'focus' AND ${events.start} <= ${end} AND ${events.end} >= ${start}`,
    );
  return (rows as unknown as readonly { start: string; end: string }[]).map((row) => ({
    start: row.start,
    end: row.end,
  }));
}

export async function getActivityHistory(
  db: DrizzleDB,
  entityId: string,
): Promise<Array<{ at: string; action: string; title: string; actor: string }>> {
  const rows = await db
    .select({
      at: activity.at,
      action: activity.action,
      title: activity.title,
      actor: activity.actor,
    })
    .from(activity)
    .where(sql`${activity.entityId} = ${entityId}`)
    .orderBy(sql`${activity.at} DESC`);
  const mapped: Array<{ at: string; action: string; title: string; actor: string }> = (
    rows as unknown as readonly { at: string; action: string; title: string; actor: string }[]
  ).map((row) => ({
    at: row.at,
    action: row.action,
    title: row.title,
    actor: row.actor,
  }));
  return mapped;
}

/**
 * Revert the most recent revertible activity entry for an event.
 *
 * - action "created": the event row is deleted (the schedule returns to its prior state).
 * - action "moved" with from/to: the event's start/end are restored.
 *
 * The activity row is marked reverted; history length is preserved.
 */
export async function revertScheduleChange(db: DrizzleDB, eventId: string): Promise<void> {
  await db.transaction(async (tx) => {
    const [entry] = await tx
      .select({
        id: activity.id,
        action: activity.action,
        from: activity.from,
        to: activity.to,
      })
      .from(activity)
      .where(
        sql`${activity.entityId} = ${eventId} AND ${activity.entity} = 'event' AND ${activity.revertible} = true AND ${activity.reverted} = false`,
      )
      .orderBy(sql`${activity.at} DESC`)
      .limit(1);
    if (!entry) return;

    if (entry.action === "created") {
      await tx.delete(events).where(sql`${events.id} = ${eventId}`);
    } else if (entry.action === "moved" && entry.from && entry.to) {
      await tx
        .update(events)
        .set({ start: entry.from, end: entry.to, updatedAt: new Date() })
        .where(sql`${events.id} = ${eventId}`);
    }

    await tx
      .update(activity)
      .set({ reverted: true, action: "reverted" })
      .where(sql`${activity.id} = ${entry.id}`);
  });
}

/**
 * Find the single development user, creating one when the database has none.
 * Alpha 0.1 is intentionally single-user; multi-user auth is a later milestone.
 */
export async function ensureDevelopmentUser(
  db: DrizzleDB,
): Promise<Pick<UserRow, "id" | "name" | "role" | "timezone">> {
  try {
    return await resolveDevelopmentUser(db);
  } catch {
    const [created] = await db
      .insert(users)
      .values({ name: null, role: "professional", timezone: "UTC", demo: false })
      .returning({ id: users.id, name: users.name, role: users.role, timezone: users.timezone });
    if (!created?.id) {
      throw new Error("failed to create the development user");
    }
    return {
      id: created.id,
      name: created.name ?? "",
      role: created.role ?? "professional",
      timezone: created.timezone ?? "UTC",
    };
  }
}

export type TaskView = Pick<
  TaskRow,
  "id" | "title" | "category" | "priority" | "status" | "due" | "estimateMin" | "notes" | "userId"
>;
export type EventView = Pick<
  EventRow,
  "id" | "title" | "start" | "end" | "kind" | "taskId" | "notes" | "userId"
>;

/** Snapshot of a locally-known task, sent so the server can own the same row. */
type TaskSnapshot = {
  id: string;
  title: string;
  category?: string | null;
  priority?: number | null;
  status?: "todo" | "doing" | "done" | null;
  due?: string | null;
  estimateMin?: number | null;
  notes?: string | null;
};

export type AssistantProposalInput = {
  proposal:
    | { type: "createTask"; task: Partial<TaskRow> & { title: string } }
    | {
        type: "createEvent";
        event: {
          title: string;
          start: string;
          end: string;
          kind: string;
          taskId?: string;
          notes?: string;
        };
      }
    | { type: "moveTask"; taskId: string; due: string; moveBlocks: boolean }
    | { type: "splitTask"; taskId: string; blocks: Array<{ start: string; end: string }> };
  /** Full local snapshot for move/split/create-with-link, so identity stays aligned. */
  taskSnapshot?: TaskSnapshot;
  /** Client-generated ids to use for created rows, keeping local and server ids equal. */
  ids?: { event?: string; blocks?: string[] };
};

export type AssistantProposalResult = {
  ok: boolean;
  summary: string;
  task?: TaskView;
  events: EventView[];
};

/** Make sure a locally-known task exists server-side under the same id. */
async function ensureTaskRow(
  tx: Parameters<Parameters<DrizzleDB["transaction"]>[0]>[0],
  user: Pick<UserRow, "id">,
  snapshot: TaskSnapshot,
): Promise<void> {
  await tx
    .insert(tasks)
    .values({
      id: snapshot.id,
      title: snapshot.title,
      category: (snapshot.category ?? "personal") as
        "design" | "dev" | "study" | "meeting" | "errand" | "personal",
      priority: snapshot.priority ?? 2,
      status: snapshot.status ?? "todo",
      due: snapshot.due ?? null,
      estimateMin: snapshot.estimateMin ?? 0,
      notes: snapshot.notes ?? "",
      userId: user.id,
      source: "assistant",
    })
    .onConflictDoNothing();
}

/**
 * Apply one approved assistant proposal in a single transaction.
 * Every write is scoped to the development user; client-supplied ids keep the
 * browser mirror and PostgreSQL rows identical. Returns plain, serializable views.
 */
export async function applyAssistantProposal(
  db: DrizzleDB,
  user: Pick<UserRow, "id">,
  input: AssistantProposalInput,
): Promise<AssistantProposalResult> {
  const { proposal, taskSnapshot, ids } = input;

  switch (proposal.type) {
    case "createTask": {
      return db.transaction(async (tx) => {
        const [task] = await tx
          .insert(tasks)
          .values({
            id: proposal.task.id ?? undefined,
            title: proposal.task.title,
            category: (proposal.task.category ?? "personal") as
              "design" | "dev" | "study" | "meeting" | "errand" | "personal",
            priority: proposal.task.priority ?? 2,
            status: proposal.task.status ?? "todo",
            due: proposal.task.due ?? null,
            estimateMin: proposal.task.estimateMin ?? 0,
            notes: proposal.task.notes ?? "",
            userId: user.id,
            source: "assistant",
          })
          .returning();
        if (!task?.id) throw new Error("failed to create task");
        await tx.insert(activity).values({
          at: new Date().toISOString(),
          entity: "task",
          entityId: task.id,
          title: task.title ?? "",
          action: "created",
          actor: "assistant",
          revertible: true,
        });
        return {
          ok: true,
          summary: `Added task “${task.title}”.`,
          task: toTaskRow(task as InsertedTask),
          events: [],
        };
      });
    }

    case "createEvent": {
      return db.transaction(async (tx) => {
        if (taskSnapshot) await ensureTaskRow(tx, user, taskSnapshot);
        const [event] = await tx
          .insert(events)
          .values({
            id: ids?.event ?? undefined,
            title: proposal.event.title,
            start: proposal.event.start,
            end: proposal.event.end,
            kind: proposal.event.kind,
            taskId: proposal.event.taskId ?? null,
            notes: proposal.event.notes ?? "",
            userId: user.id,
            source: "assistant",
          })
          .returning();
        if (!event?.id) throw new Error("failed to create event");
        await tx.insert(activity).values({
          at: new Date().toISOString(),
          entity: "event",
          entityId: event.id,
          title: event.title ?? "Focus block",
          action: "created",
          actor: "assistant",
          revertible: true,
        });
        return {
          ok: true,
          summary: `Blocked ${event.start} for “${event.title}”.`,
          events: [toEventRow(event as InsertedEvent)],
        };
      });
    }

    case "moveTask": {
      if (!taskSnapshot) return { ok: false, summary: "That task no longer exists.", events: [] };
      return db.transaction(async (tx) => {
        await ensureTaskRow(tx, user, taskSnapshot);
        const [current] = await tx
          .select({ id: tasks.id, title: tasks.title, due: tasks.due })
          .from(tasks)
          .where(and(eq(tasks.id, proposal.taskId), eq(tasks.userId, user.id)))
          .limit(1);
        if (!current) return { ok: false, summary: "That task no longer exists.", events: [] };

        const oldDue = current.due;
        const [updated] = await tx
          .update(tasks)
          .set({ due: proposal.due, updatedAt: new Date() })
          .where(and(eq(tasks.id, current.id), eq(tasks.userId, user.id)))
          .returning({ id: tasks.id, title: tasks.title });

        const moved: EventView[] = [];
        if (proposal.moveBlocks && oldDue) {
          const delta = new Date(proposal.due).getTime() - new Date(oldDue).getTime();
          const blocks = await tx
            .select({ id: events.id, start: events.start, end: events.end })
            .from(events)
            .where(
              and(
                eq(events.taskId, current.id),
                eq(events.userId, user.id),
                sql`${events.start} > ${new Date(Date.now() - 864e5).toISOString()}`,
              ),
            );
          for (const block of blocks) {
            const start = new Date(new Date(block.start).getTime() + delta).toISOString();
            const end = new Date(new Date(block.end).getTime() + delta).toISOString();
            const [movedRow] = await tx
              .update(events)
              .set({ start, end, updatedAt: new Date() })
              .where(and(eq(events.id, block.id), eq(events.userId, user.id)))
              .returning();
            if (movedRow) moved.push(toEventRow(movedRow as InsertedEvent));
          }
        }

        await tx.insert(activity).values({
          at: new Date().toISOString(),
          entity: "task",
          entityId: current.id,
          title: current.title ?? "",
          action: "moved",
          field: "due",
          from: oldDue,
          to: proposal.due,
          actor: "assistant",
          revertible: true,
        });
        return {
          ok: true,
          summary: `Moved “${updated?.title ?? current.title}” to ${proposal.due}.`,
          events: moved,
        };
      });
    }

    case "splitTask": {
      if (!taskSnapshot) return { ok: false, summary: "That task no longer exists.", events: [] };
      return db.transaction(async (tx) => {
        await ensureTaskRow(tx, user, taskSnapshot);
        const created: EventView[] = [];
        for (const [i, block] of proposal.blocks.entries()) {
          const [event] = await tx
            .insert(events)
            .values({
              id: ids?.blocks?.[i] ?? undefined,
              title: `${taskSnapshot.title} · part ${i + 1}`,
              start: block.start,
              end: block.end,
              kind: "focus",
              taskId: proposal.taskId,
              notes: "",
              userId: user.id,
              source: "assistant",
            })
            .returning();
          if (!event?.id) throw new Error("failed to create focus block");
          created.push(toEventRow(event as InsertedEvent));
          await tx.insert(activity).values({
            at: new Date().toISOString(),
            entity: "event",
            entityId: event.id,
            title: event.title ?? "Focus block",
            action: "created",
            actor: "assistant",
            revertible: true,
          });
        }
        return {
          ok: true,
          summary: `Reserved ${created.length} focus blocks for “${taskSnapshot.title}”.`,
          events: created,
        };
      });
    }
  }
}

export interface ServerStore {
  _unused: typeof StoreType;
}

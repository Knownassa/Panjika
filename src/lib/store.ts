import { create } from "zustand";
import { persist, createJSONStorage, type StateStorage } from "zustand/middleware";
import { get as idbGet, set as idbSet, del as idbDel } from "idb-keyval";
import type {
  Activity,
  CalEvent,
  Dismissal,
  Habit,
  InboxItem,
  Message,
  Note,
  Proposal,
  Reminder,
  Settings,
  Task,
} from "./types";
import { addMinutes, formatDayTime } from "./dates";
import { applyProposalFn, revertEventFn } from "@/functions/proposal";

// The app was previously called AmarCal. State written under that key is carried
// over on first read so renaming the product never drops a user's data.
const LEGACY_STORAGE_KEY = "amarcal-v1";

const idbStorage: StateStorage = {
  getItem: async (k) => {
    if (typeof indexedDB === "undefined") return null;
    const value = await idbGet(k);
    if (value != null) return value;
    const legacy = await idbGet(LEGACY_STORAGE_KEY);
    if (legacy == null) return null;
    await idbSet(k, legacy);
    await idbDel(LEGACY_STORAGE_KEY);
    return legacy;
  },
  setItem: async (k, v) => {
    if (typeof indexedDB !== "undefined") await idbSet(k, v);
  },
  removeItem: async (k) => {
    if (typeof indexedDB !== "undefined") await idbDel(k);
  },
};

export const uid = () => crypto.randomUUID();
const now = () => new Date().toISOString();

export const defaultSettings = (): Settings => ({
  onboarded: false,
  name: "",
  role: "professional",
  timezone: typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : "UTC",
  workStart: 9,
  workEnd: 18,
  mode: "balanced",
  quietStart: 22,
  quietEnd: 7,
  browserNotifs: false,
  defaultLeadMin: 10,
  aiUseNotes: false,
  aiUseTasks: true,
  approveExternal: true,
  motionIntensity: "subtle",
  theme: "system",
  widgets: [
    { id: "attention", visible: true },
    { id: "timeline", visible: true },
    { id: "priorities", visible: true },
    { id: "reminder", visible: true },
    { id: "habits", visible: true },
    { id: "capture", visible: true },
  ],
  goals: [],
  demo: false,
});

type Actor = Activity["actor"];

export interface AppState {
  hydrated: boolean;
  tasks: Task[];
  events: CalEvent[];
  reminders: Reminder[];
  habits: Habit[];
  notes: Note[];
  messages: Message[];
  activity: Activity[];
  inbox: InboxItem[];
  memory: string[];
  dismissals: Record<string, Dismissal>;
  settings: Settings;

  updateSettings: (p: Partial<Settings>) => void;
  addTask: (t: Partial<Task> & { title: string }, actor?: Actor) => Task;
  updateTask: (id: string, p: Partial<Task>, actor?: Actor) => void;
  deleteTask: (id: string) => void;
  addEvent: (
    e: Omit<CalEvent, "id" | "createdAt" | "updatedAt" | "source"> & {
      source?: CalEvent["source"];
      id?: string;
    },
    actor?: Actor,
  ) => CalEvent;
  updateEvent: (id: string, p: Partial<CalEvent>, actor?: Actor) => void;
  deleteEvent: (id: string) => void;
  addReminder: (
    r: Omit<Reminder, "id" | "createdAt" | "status" | "snoozeCount" | "source"> & {
      source?: Reminder["source"];
    },
    actor?: Actor,
  ) => Reminder;
  updateReminder: (id: string, p: Partial<Reminder>) => void;
  snoozeReminder: (id: string, min: number) => void;
  deleteReminder: (id: string) => void;
  addHabit: (h: Omit<Habit, "id" | "createdAt" | "completions">, actor?: Actor) => Habit;
  updateHabit: (id: string, p: Partial<Habit>) => void;
  toggleHabitDay: (id: string, day: string) => void;
  deleteHabit: (id: string) => void;
  addNote: (n: Partial<Note>) => Note;
  updateNote: (id: string, p: Partial<Note>) => void;
  deleteNote: (id: string) => void;
  addMessage: (m: Omit<Message, "id" | "createdAt">) => Message;
  setProposalState: (id: string, s: Message["proposalState"]) => void;
  /** Approved proposals run against PostgreSQL first; ok is false when nothing was written. */
  applyProposal: (p: Proposal) => Promise<{ ok: boolean; summary: string }>;
  revertActivity: (id: string) => Promise<void>;
  pushInbox: (i: Omit<InboxItem, "id" | "at" | "read">) => void;
  markInboxRead: () => void;
  clearInbox: () => void;
  dismiss: (key: string, d: Dismissal) => void;
  setMemory: (m: string[]) => void;
  loadData: (d: Partial<AppState>) => void;
  clearDemo: () => void;
  resetAll: () => void;
}

const fmtTime = (iso?: string) => (iso ? formatDayTime(iso) : "none");

/** The local task shape the server needs to own the same row under the same id. */
const taskSnapshotOf = (t: Task) => ({
  id: t.id,
  title: t.title,
  category: t.category,
  priority: t.priority,
  status: t.status,
  due: t.due ?? null,
  estimateMin: t.estimateMin ?? 0,
  notes: t.notes,
});

export const useApp = create<AppState>()(
  persist(
    (set, get) => {
      const log = (a: Omit<Activity, "id" | "at">) =>
        set((s) => ({ activity: [{ ...a, id: uid(), at: now() }, ...s.activity].slice(0, 1000) }));

      return {
        hydrated: false,
        tasks: [],
        events: [],
        reminders: [],
        habits: [],
        notes: [],
        messages: [],
        activity: [],
        inbox: [],
        memory: [],
        dismissals: {},
        settings: defaultSettings(),

        updateSettings: (p) => set((s) => ({ settings: { ...s.settings, ...p } })),

        addTask: (t, actor = "you") => {
          const task: Task = {
            id: uid(),
            category: "personal",
            priority: 2,
            status: "todo",
            notes: "",
            postponeCount: 0,
            source: actor === "assistant" ? "assistant" : "local",
            createdAt: now(),
            updatedAt: now(),
            ...t,
          };
          set((s) => ({ tasks: [task, ...s.tasks] }));
          log({ entity: "task", entityId: task.id, title: task.title, action: "created", actor });
          return task;
        },
        updateTask: (id, p, actor = "you") => {
          const old = get().tasks.find((t) => t.id === id);
          if (!old) return;
          const patch = { ...p };
          if (p.due && old.due && new Date(p.due) > new Date(old.due))
            patch.postponeCount = old.postponeCount + 1;
          set((s) => ({
            tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...patch, updatedAt: now() } : t)),
          }));
          if (p.due !== undefined && p.due !== old.due)
            log({
              entity: "task",
              entityId: id,
              title: old.title,
              action: "moved",
              field: "due",
              from: old.due,
              to: p.due,
              actor,
              revertible: true,
            });
          if (p.status && p.status !== old.status)
            log({
              entity: "task",
              entityId: id,
              title: old.title,
              action: p.status === "done" ? "completed" : "updated",
              field: "status",
              from: old.status,
              to: p.status,
              actor,
              revertible: true,
            });
          if (p.priority && p.priority !== old.priority)
            log({
              entity: "task",
              entityId: id,
              title: old.title,
              action: "updated",
              field: "priority",
              from: String(old.priority),
              to: String(p.priority),
              actor,
              revertible: true,
            });
          if (p.title && p.title !== old.title)
            log({
              entity: "task",
              entityId: id,
              title: p.title,
              action: "updated",
              field: "title",
              from: old.title,
              to: p.title,
              actor,
            });
        },
        deleteTask: (id) => {
          const old = get().tasks.find((t) => t.id === id);
          set((s) => ({
            tasks: s.tasks.filter((t) => t.id !== id),
            events: s.events.map((e) => (e.taskId === id ? { ...e, taskId: undefined } : e)),
          }));
          if (old)
            log({
              entity: "task",
              entityId: id,
              title: old.title,
              action: "deleted",
              actor: "you",
            });
        },

        addEvent: (e, actor = "you") => {
          const ev: CalEvent = {
            source: actor === "assistant" ? "assistant" : "local",
            ...e,
            id: e.id ?? uid(),
            createdAt: now(),
            updatedAt: now(),
          };
          set((s) => ({ events: [...s.events, ev] }));
          log({
            entity: "event",
            entityId: ev.id,
            title: ev.title,
            action: "created",
            to: `${fmtTime(ev.start)}`,
            actor,
            // Assistant-created blocks are mirrored from PostgreSQL and can be
            // undone there, so History offers Undo for them.
            revertible: actor === "assistant",
          });
          return ev;
        },
        updateEvent: (id, p, actor = "you") => {
          const old = get().events.find((e) => e.id === id);
          if (!old) return;
          set((s) => ({
            events: s.events.map((e) => (e.id === id ? { ...e, ...p, updatedAt: now() } : e)),
          }));
          if ((p.start && p.start !== old.start) || (p.end && p.end !== old.end))
            log({
              entity: "event",
              entityId: id,
              title: old.title,
              action: "moved",
              field: "time",
              from: `${old.start}|${old.end}`,
              to: `${p.start ?? old.start}|${p.end ?? old.end}`,
              actor,
              revertible: old.source !== "ics" || true,
            });
          else if (p.title && p.title !== old.title)
            log({
              entity: "event",
              entityId: id,
              title: p.title,
              action: "updated",
              field: "title",
              from: old.title,
              to: p.title,
              actor,
            });
        },
        deleteEvent: (id) => {
          const old = get().events.find((e) => e.id === id);
          set((s) => ({ events: s.events.filter((e) => e.id !== id) }));
          if (old)
            log({
              entity: "event",
              entityId: id,
              title: old.title,
              action: "deleted",
              actor: "you",
            });
        },

        addReminder: (r, actor = "you") => {
          const rem: Reminder = {
            source: actor === "assistant" ? "assistant" : "local",
            ...r,
            id: uid(),
            createdAt: now(),
            status: "pending",
            snoozeCount: 0,
          };
          set((s) => ({ reminders: [...s.reminders, rem] }));
          log({
            entity: "reminder",
            entityId: rem.id,
            title: rem.title,
            action: "created",
            to: rem.at,
            actor,
          });
          return rem;
        },
        updateReminder: (id, p) => {
          const old = get().reminders.find((r) => r.id === id);
          set((s) => ({ reminders: s.reminders.map((r) => (r.id === id ? { ...r, ...p } : r)) }));
          if (old && p.at && p.at !== old.at)
            log({
              entity: "reminder",
              entityId: id,
              title: old.title,
              action: "moved",
              field: "at",
              from: old.at,
              to: p.at,
              actor: "you",
              revertible: true,
            });
          if (old && p.status === "done")
            log({
              entity: "reminder",
              entityId: id,
              title: old.title,
              action: "completed",
              actor: "you",
            });
        },
        snoozeReminder: (id, min) => {
          const old = get().reminders.find((r) => r.id === id);
          if (!old) return;
          const at = addMinutes(new Date(), min + old.leadMin).toISOString();
          set((s) => ({
            reminders: s.reminders.map((r) =>
              r.id === id ? { ...r, at, status: "pending", snoozeCount: r.snoozeCount + 1 } : r,
            ),
          }));
          log({
            entity: "reminder",
            entityId: id,
            title: old.title,
            action: "moved",
            field: "at",
            from: old.at,
            to: at,
            actor: "you",
            revertible: true,
          });
        },
        deleteReminder: (id) => set((s) => ({ reminders: s.reminders.filter((r) => r.id !== id) })),

        addHabit: (h, actor = "you") => {
          const habit: Habit = { ...h, id: uid(), createdAt: now(), completions: [] };
          set((s) => ({ habits: [...s.habits, habit] }));
          log({ entity: "habit", entityId: habit.id, title: habit.name, action: "created", actor });
          return habit;
        },
        updateHabit: (id, p) =>
          set((s) => ({ habits: s.habits.map((h) => (h.id === id ? { ...h, ...p } : h)) })),
        toggleHabitDay: (id, day) => {
          const h = get().habits.find((x) => x.id === id);
          if (!h) return;
          const has = h.completions.includes(day);
          set((s) => ({
            habits: s.habits.map((x) =>
              x.id === id
                ? {
                    ...x,
                    completions: has
                      ? x.completions.filter((d) => d !== day)
                      : [...x.completions, day],
                  }
                : x,
            ),
          }));
          if (!has)
            log({
              entity: "habit",
              entityId: id,
              title: h.name,
              action: "completed",
              to: day,
              actor: "you",
            });
        },
        deleteHabit: (id) => set((s) => ({ habits: s.habits.filter((h) => h.id !== id) })),

        addNote: (n) => {
          const note: Note = {
            title: "",
            body: "",
            ...n,
            id: uid(),
            createdAt: now(),
            updatedAt: now(),
          };
          set((s) => ({ notes: [note, ...s.notes] }));
          log({
            entity: "note",
            entityId: note.id,
            title: note.title || "Untitled note",
            action: "created",
            actor: "you",
          });
          return note;
        },
        updateNote: (id, p) =>
          set((s) => ({
            notes: s.notes.map((n) => (n.id === id ? { ...n, ...p, updatedAt: now() } : n)),
          })),
        deleteNote: (id) => set((s) => ({ notes: s.notes.filter((n) => n.id !== id) })),

        addMessage: (m) => {
          const msg: Message = { ...m, id: uid(), createdAt: now() };
          set((s) => ({ messages: [...s.messages, msg] }));
          return msg;
        },
        setProposalState: (id, st) =>
          set((s) => ({
            messages: s.messages.map((m) => (m.id === id ? { ...m, proposalState: st } : m)),
          })),

        applyProposal: async (p) => {
          // Approved proposals go to PostgreSQL first; the browser mirror is
          // only updated after the database confirms, so a failed operation
          // can never leave the two out of sync. Server-generated summaries
          // are authoritative — we never claim success for a local-only write.
          const fail = (summary: string) => ({ ok: false, summary });
          const ok = (summary: string) => ({ ok: true, summary });

          try {
            switch (p.type) {
              case "createTask": {
                // Generate the id here so the local task and the PostgreSQL row
                // share one identity.
                const id = uid();
                const res = await applyProposalFn({
                  data: { proposal: { type: "createTask", task: { ...p.task, id } } },
                });
                if (!res.ok) return fail(res.summary);
                const t = get().addTask({ ...p.task, id }, "assistant");
                return ok(res.summary || `Added task “${t.title}”.`);
              }
              case "createEvent": {
                const id = uid();
                const linked = p.event.taskId
                  ? get().tasks.find((t) => t.id === p.event.taskId)
                  : undefined;
                const res = await applyProposalFn({
                  data: {
                    proposal: {
                      type: "createEvent",
                      event: {
                        title: p.event.title,
                        start: p.event.start,
                        end: p.event.end,
                        kind: p.event.kind,
                        taskId: p.event.taskId,
                        notes: p.event.notes,
                      },
                    },
                    taskSnapshot: linked ? taskSnapshotOf(linked) : undefined,
                    ids: { event: id },
                  },
                });
                if (!res.ok) return fail(res.summary);
                const e = get().addEvent({ ...p.event, id }, "assistant");
                return ok(`Blocked ${formatDayTime(e.start)} for “${e.title}”.`);
              }
              case "createReminder": {
                // Reminders and habits have no PostgreSQL server function yet;
                // say so instead of implying a database write happened.
                const r = get().addReminder(p.reminder, "assistant");
                return ok(`Reminder set for ${formatDayTime(r.at)} — saved on this device.`);
              }
              case "createHabit": {
                const h = get().addHabit(p.habit, "assistant");
                return ok(`Habit “${h.name}” created — saved on this device.`);
              }
              case "moveTask": {
                const task = get().tasks.find((t) => t.id === p.taskId);
                if (!task) return fail("That task no longer exists.");
                const res = await applyProposalFn({
                  data: { proposal: p, taskSnapshot: taskSnapshotOf({ ...task, due: p.due }) },
                });
                if (!res.ok) return fail(res.summary);
                get().updateTask(p.taskId, { due: p.due }, "assistant");
                if (p.moveBlocks && task.due) {
                  const delta = new Date(p.due).getTime() - new Date(task.due).getTime();
                  get()
                    .events.filter(
                      (e) =>
                        e.taskId === task.id && new Date(e.start) > new Date(Date.now() - 864e5),
                    )
                    .forEach((e) =>
                      get().updateEvent(
                        e.id,
                        {
                          start: new Date(new Date(e.start).getTime() + delta).toISOString(),
                          end: new Date(new Date(e.end).getTime() + delta).toISOString(),
                        },
                        "assistant",
                      ),
                    );
                }
                return ok(`Moved “${task.title}” to ${formatDayTime(p.due)}.`);
              }
              case "splitTask": {
                const task = get().tasks.find((t) => t.id === p.taskId);
                if (!task) return fail("That task no longer exists.");
                const blockIds = p.blocks.map(() => uid());
                const res = await applyProposalFn({
                  data: {
                    proposal: p,
                    taskSnapshot: taskSnapshotOf(task),
                    ids: { blocks: blockIds },
                  },
                });
                if (!res.ok) return fail(res.summary);
                p.blocks.forEach((b, i) =>
                  get().addEvent(
                    {
                      title: `${task.title} · part ${i + 1}`,
                      start: b.start,
                      end: b.end,
                      kind: "focus",
                      taskId: task.id,
                      repeat: "none",
                      notes: "",
                      id: blockIds[i],
                    },
                    "assistant",
                  ),
                );
                return ok(`Reserved ${p.blocks.length} focus blocks for “${task.title}”.`);
              }
            }
          } catch (error) {
            // The database was unreachable or rejected the write: nothing was
            // changed anywhere. Report it plainly and leave the proposal open
            // so the user can retry.
            console.warn("applyProposal: PostgreSQL write failed; nothing was changed", error);
            return fail(
              "I couldn't reach the database, so nothing was changed. Your plan is unchanged — try again in a moment.",
            );
          }
        },

        revertActivity: async (id) => {
          const a = get().activity.find((x) => x.id === id);
          if (!a || !a.revertible || a.reverted) return;
          // Assistant-created schedule rows live in PostgreSQL too: revert there
          // first, and if the database says no, change nothing locally either.
          if (a.entity === "event") {
            const ev = get().events.find((e) => e.id === a.entityId);
            if (ev?.source === "assistant") {
              try {
                await revertEventFn({ data: { eventId: a.entityId } });
              } catch (error) {
                console.warn("revertActivity: server revert failed; keeping the entry", error);
                return;
              }
            }
          }
          if (a.entity === "event" && a.action === "created") {
            set((s) => ({ events: s.events.filter((e) => e.id !== a.entityId) }));
          } else if (a.entity === "event" && a.field === "time" && a.from) {
            const [start, end] = a.from.split("|");
            get().updateEvent(a.entityId, { start, end });
          } else if (a.entity === "task" && a.field === "due") {
            set((s) => ({
              tasks: s.tasks.map((t) =>
                t.id === a.entityId ? { ...t, due: a.from, updatedAt: now() } : t,
              ),
            }));
          } else if (a.entity === "task" && a.field === "status" && a.from) {
            set((s) => ({
              tasks: s.tasks.map((t) =>
                t.id === a.entityId ? { ...t, status: a.from as Task["status"] } : t,
              ),
            }));
          } else if (a.entity === "task" && a.field === "priority" && a.from) {
            set((s) => ({
              tasks: s.tasks.map((t) =>
                t.id === a.entityId ? { ...t, priority: Number(a.from) as Task["priority"] } : t,
              ),
            }));
          } else if (a.entity === "reminder" && a.field === "at" && a.from) {
            set((s) => ({
              reminders: s.reminders.map((r) =>
                r.id === a.entityId ? { ...r, at: a.from!, status: "pending" } : r,
              ),
            }));
          } else return;
          set((s) => ({
            activity: [
              {
                id: uid(),
                at: now(),
                entity: a.entity,
                entityId: a.entityId,
                title: a.title,
                action: "reverted",
                field: a.field,
                from: a.to,
                to: a.from,
                actor: "you",
              },
              ...s.activity.map((x) => (x.id === id ? { ...x, reverted: true } : x)),
            ],
          }));
        },

        pushInbox: (i) =>
          set((s) => ({
            inbox: [{ ...i, id: uid(), at: now(), read: false }, ...s.inbox].slice(0, 200),
          })),
        markInboxRead: () => set((s) => ({ inbox: s.inbox.map((i) => ({ ...i, read: true })) })),
        clearInbox: () => set({ inbox: [] }),
        dismiss: (key, d) => set((s) => ({ dismissals: { ...s.dismissals, [key]: d } })),
        setMemory: (m) => set({ memory: m }),
        loadData: (d) => set(d),
        clearDemo: () =>
          set((s) => ({
            tasks: s.tasks.filter((x) => !x.demo),
            events: s.events.filter((x) => !x.demo),
            reminders: s.reminders.filter((x) => !x.demo),
            habits: s.habits.filter((x) => !x.demo),
            notes: s.notes.filter((x) => !x.demo),
            messages: s.messages.filter((x) => !x.demo),
            activity: s.activity.filter((x) => x.actor !== "demo"),
            settings: { ...s.settings, demo: false },
          })),
        resetAll: () =>
          set({
            tasks: [],
            events: [],
            reminders: [],
            habits: [],
            notes: [],
            messages: [],
            activity: [],
            inbox: [],
            memory: [],
            dismissals: {},
            settings: defaultSettings(),
          }),
      };
    },
    {
      name: "panjika-v1",
      storage: createJSONStorage(() => idbStorage),
      partialize: ({ hydrated: _h, ...rest }) => rest as unknown as AppState,
      onRehydrateStorage: () => () => useApp.setState({ hydrated: true }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<AppState>;
        return { ...current, ...p, settings: { ...current.settings, ...(p.settings ?? {}) } };
      },
    },
  ),
);

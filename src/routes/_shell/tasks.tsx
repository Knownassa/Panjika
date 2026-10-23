import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { addDays, isBefore, isSameDay, startOfDay } from "date-fns";
import { Check, ListTodo, Plus } from "lucide-react";

import { useApp } from "@/lib/store";
import { dayKey, fmtTime, relDay } from "@/lib/dates";
import { CATEGORY_DOT, CATEGORY_LABEL } from "@/lib/category-style";
import type { Task } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Empty, Segmented } from "@/components/Screen";

export const Route = createFileRoute("/_shell/tasks")({
  component: TasksPage,
});

type Filter = "open" | "done" | "all";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "open", label: "Open" },
  { value: "done", label: "Done" },
  { value: "all", label: "All" },
];

function TaskRow({ task }: { task: Task }) {
  const updateTask = useApp((s) => s.updateTask);
  const done = task.status === "done";
  return (
    <li className="flex items-start gap-3 rounded-2xl border border-border bg-card p-3 shadow-soft">
      <button
        type="button"
        onClick={() => updateTask(task.id, { status: done ? "todo" : "done" })}
        aria-label={done ? `Reopen “${task.title}”` : `Mark “${task.title}” complete`}
        aria-pressed={done}
        className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2 transition-colors ${
          done
            ? "border-success bg-success text-success-foreground"
            : "border-muted-foreground/25 text-transparent hover:border-primary hover:bg-primary-soft hover:text-primary"
        }`}
      >
        <Check className="size-3" strokeWidth={3} />
      </button>
      <Link
        to="/tasks/$taskId"
        params={{ taskId: task.id }}
        className="min-w-0 flex-1 outline-none focus-visible:underline"
      >
        <p
          className={`text-sm font-medium leading-snug ${done ? "text-muted-foreground line-through" : ""}`}
        >
          {task.title}
        </p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-muted-foreground">
          <span className={`size-1.5 rounded-full ${CATEGORY_DOT[task.category]}`} aria-hidden />
          <span>{CATEGORY_LABEL[task.category]}</span>
          <span>· {task.due ? `${relDay(task.due)} ${fmtTime(task.due)}` : "No due date"}</span>
          {task.priority === 1 && <span className="font-semibold text-warning">High</span>}
        </p>
      </Link>
    </li>
  );
}

function TasksPage() {
  const tasks = useApp((s) => s.tasks);
  const addTask = useApp((s) => s.addTask);
  const [filter, setFilter] = useState<Filter>("open");
  const [draft, setDraft] = useState("");

  const today = startOfDay(new Date());
  const tomorrow = addDays(today, 1);

  const visible = tasks.filter((t) =>
    filter === "all" ? true : filter === "done" ? t.status === "done" : t.status !== "done",
  );

  const overdue: Task[] = [];
  const dueToday: Task[] = [];
  const upcoming: Task[] = [];
  const someday: Task[] = [];
  const completed: Task[] = [];

  for (const t of visible) {
    if (t.status === "done") completed.push(t);
    else if (!t.due) someday.push(t);
    else if (isBefore(new Date(t.due), today)) overdue.push(t);
    else if (isSameDay(new Date(t.due), today)) dueToday.push(t);
    else upcoming.push(t);
  }

  const byDue = (a: Task, b: Task) => (a.due ?? "").localeCompare(b.due ?? "");
  overdue.sort(byDue);
  dueToday.sort(byDue);
  upcoming.sort(byDue);

  const groups: { key: string; label: string; items: Task[] }[] = [
    { key: "overdue", label: "Overdue", items: overdue },
    { key: "today", label: "Today", items: dueToday },
    { key: "upcoming", label: "Upcoming", items: upcoming },
    { key: "someday", label: "Someday", items: someday },
    { key: "completed", label: "Completed", items: completed },
  ].filter((g) => g.items.length > 0);

  const submit = () => {
    const title = draft.trim();
    if (!title) return;
    addTask({ title });
    setDraft("");
  };

  return (
    <div className="space-y-5">
      <Segmented value={filter} options={FILTERS} onChange={setFilter} label="Filter tasks" />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="flex items-center gap-2 rounded-full border border-border bg-card p-1.5 pl-4 shadow-soft focus-within:shadow-float"
      >
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add a task…"
          aria-label="New task title"
          className="h-9 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
        />
        <Button
          type="submit"
          size="icon"
          className="size-9 shrink-0 rounded-full"
          disabled={!draft.trim()}
          aria-label="Add task"
        >
          <Plus className="size-4" />
        </Button>
      </form>

      <p className="px-1 text-[11px] text-muted-foreground">
        {visible.length} {visible.length === 1 ? "task" : "tasks"} · tomorrow is{" "}
        {tomorrow.toLocaleDateString(undefined, { weekday: "long" })}
      </p>

      {groups.length === 0 ? (
        <Empty
          icon={ListTodo}
          title={filter === "done" ? "Nothing completed yet." : "No tasks here."}
          hint="Capture one above, or tell the assistant what you need to do."
        />
      ) : (
        groups.map((g) => (
          <section key={g.key} aria-label={g.label} className="space-y-2">
            <div className="flex items-baseline justify-between">
              <h2 className="eyebrow">{g.label}</h2>
              <span className="text-[11px] tabular-nums text-muted-foreground">
                {g.items.length}
              </span>
            </div>
            <ul className="space-y-2">
              {g.items.map((t) => (
                <TaskRow key={t.id} task={t} />
              ))}
            </ul>
          </section>
        ))
      )}

      <p className="px-1 text-[11px] text-muted-foreground">
        Open a task to change its date, add notes, or plan it with the assistant.
      </p>
    </div>
  );
}

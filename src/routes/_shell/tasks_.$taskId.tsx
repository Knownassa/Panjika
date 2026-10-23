import { useState } from "react";
import { createFileRoute, Link, useNavigate, useParams } from "@tanstack/react-router";
import { ArrowLeft, Check, Trash2 } from "lucide-react";

import { useApp } from "@/lib/store";
import { fromLocalInput, toLocalInput } from "@/lib/dates";
import { CATEGORIES, CATEGORY_DOT, CATEGORY_LABEL, PRIORITY_LABEL } from "@/lib/category-style";
import type { Category, Priority, TaskStatus } from "@/lib/types";
import { ChatView } from "@/components/ChatView";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Segmented } from "@/components/Screen";

export const Route = createFileRoute("/_shell/tasks_/$taskId")({
  component: TaskDetail,
});

const STATUS: { value: TaskStatus; label: string }[] = [
  { value: "todo", label: "To do" },
  { value: "doing", label: "Doing" },
  { value: "done", label: "Done" },
];

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="eyebrow">{label}</span>
      {children}
    </label>
  );
}

function TaskDetail() {
  const { taskId } = useParams({ from: "/_shell/tasks_/$taskId" });
  const task = useApp((s) => s.tasks.find((t) => t.id === taskId));
  const updateTask = useApp((s) => s.updateTask);
  const deleteTask = useApp((s) => s.deleteTask);
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);

  if (!task) {
    return (
      <div className="space-y-4 pt-6 text-center">
        <p className="text-sm text-muted-foreground">This task no longer exists.</p>
        <Link to="/tasks" className="text-sm font-medium text-primary">
          Back to tasks
        </Link>
      </div>
    );
  }

  const remove = () => {
    deleteTask(task.id);
    void navigate({ to: "/tasks" });
  };

  return (
    <div className="space-y-5">
      <Link
        to="/tasks"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" /> All tasks
      </Link>

      <div className="space-y-2">
        <Input
          defaultValue={task.title}
          aria-label="Task title"
          onBlur={(e) => {
            const next = e.target.value.trim();
            if (next && next !== task.title) updateTask(task.id, { title: next });
            else e.target.value = task.title;
          }}
          className="h-auto border-0 bg-transparent px-0 font-display text-xl font-semibold shadow-none focus-visible:ring-0"
        />
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
          <span className={`size-1.5 rounded-full ${CATEGORY_DOT[task.category]}`} aria-hidden />
          <span>{CATEGORY_LABEL[task.category]}</span>
          <span>· {PRIORITY_LABEL[task.priority]}</span>
          {task.postponeCount > 0 && <span>· postponed {task.postponeCount}×</span>}
          {task.source !== "local" && <span>· from {task.source}</span>}
        </div>
      </div>

      <Segmented
        value={task.status}
        options={STATUS}
        onChange={(status) => updateTask(task.id, { status })}
        label="Task status"
      />

      <div className="grid grid-cols-2 gap-3 rounded-2xl border border-border bg-card p-3 shadow-soft">
        <Field label="Due">
          <Input
            type="datetime-local"
            value={toLocalInput(task.due)}
            onChange={(e) => updateTask(task.id, { due: fromLocalInput(e.target.value) })}
            className="h-9"
          />
        </Field>
        <Field label="Estimate">
          <Input
            type="number"
            min={0}
            step={5}
            value={task.estimateMin ?? ""}
            placeholder="minutes"
            onChange={(e) =>
              updateTask(task.id, {
                estimateMin: e.target.value ? Number(e.target.value) : undefined,
              })
            }
            className="h-9"
          />
        </Field>
        <Field label="Category">
          <select
            value={task.category}
            onChange={(e) => updateTask(task.id, { category: e.target.value as Category })}
            className="h-9 w-full rounded-md border border-input bg-transparent px-2 text-sm"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABEL[c]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Priority">
          <select
            value={task.priority}
            onChange={(e) => updateTask(task.id, { priority: Number(e.target.value) as Priority })}
            className="h-9 w-full rounded-md border border-input bg-transparent px-2 text-sm"
          >
            {([1, 2, 3] as Priority[]).map((p) => (
              <option key={p} value={p}>
                {PRIORITY_LABEL[p]}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <Field label="Notes">
        <Textarea
          defaultValue={task.notes}
          rows={4}
          placeholder="Anything worth remembering about this task…"
          onBlur={(e) => {
            if (e.target.value !== task.notes) updateTask(task.id, { notes: e.target.value });
          }}
        />
      </Field>

      <section aria-label="Plan with the assistant" className="space-y-2">
        <h2 className="eyebrow">Plan this with the assistant</h2>
        <div className="flex min-h-[18rem] flex-col rounded-2xl border border-border bg-canvas/40 p-3">
          <ChatView threadId={task.id} threadTask={task} />
        </div>
      </section>

      <div className="flex items-center justify-between gap-2 pb-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => updateTask(task.id, { status: task.status === "done" ? "todo" : "done" })}
          className="rounded-full"
        >
          <Check className="size-4" />
          {task.status === "done" ? "Reopen" : "Mark complete"}
        </Button>
        {confirming ? (
          <span className="flex items-center gap-2">
            <Button variant="destructive" size="sm" onClick={remove} className="rounded-full">
              Delete for good
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setConfirming(false)}
              className="rounded-full"
            >
              Keep
            </Button>
          </span>
        ) : (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setConfirming(true)}
            className="rounded-full text-muted-foreground"
          >
            <Trash2 className="size-4" /> Delete
          </Button>
        )}
      </div>
    </div>
  );
}

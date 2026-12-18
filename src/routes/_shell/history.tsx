import { createFileRoute } from "@tanstack/react-router";
import { History as HistoryIcon, RotateCcw } from "lucide-react";

import { useApp } from "@/lib/store";
import { fmtTime, relDay } from "@/lib/dates";
import type { Activity } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/Screen";

export const Route = createFileRoute("/_shell/history")({
  component: HistoryPage,
});

const VERBS: Record<Activity["action"], string> = {
  created: "Created",
  updated: "Updated",
  deleted: "Deleted",
  completed: "Completed",
  moved: "Moved",
  reverted: "Reverted",
};

const NOUNS: Record<Activity["entity"], string> = {
  task: "task",
  event: "event",
  reminder: "reminder",
  habit: "habit",
  note: "note",
};

function describe(a: Activity) {
  const parts = [`${VERBS[a.action]} ${NOUNS[a.entity]}`];
  if (a.field) parts.push(`· ${a.field}`);
  return parts.join(" ");
}

function HistoryPage() {
  const activity = useApp((s) => s.activity);
  const revertActivity = useApp((s) => s.revertActivity);

  return (
    <div className="space-y-4">
      <p className="text-[11px] text-muted-foreground">
        Every change the assistant or you make is logged here. Anything marked revertible can be
        undone.
      </p>

      {activity.length === 0 ? (
        <Empty
          icon={HistoryIcon}
          title="Nothing has happened yet."
          hint="Create a task or plan something with the assistant and it will show up here."
        />
      ) : (
        <ul className="space-y-2">
          {activity.map((a) => (
            <li
              key={a.id}
              className={`rounded-2xl border border-border bg-card p-3 shadow-soft ${
                a.reverted ? "opacity-55" : ""
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{a.title}</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {describe(a)} · {a.actor === "assistant" ? "assistant" : a.actor}
                  </p>
                  {(a.from || a.to) && (
                    <p className="mt-1 truncate text-[11px] tabular-nums text-muted-foreground/80">
                      {a.from ? `${a.from} → ` : ""}
                      {a.to ?? "—"}
                    </p>
                  )}
                  <p className="mt-1 text-[10px] text-muted-foreground/70">
                    {relDay(a.at)} {fmtTime(a.at)}
                    {a.reverted ? " · already reverted" : ""}
                  </p>
                </div>
                {a.revertible && !a.reverted && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="shrink-0 rounded-full px-2 text-[11px] text-primary"
                    onClick={() => revertActivity(a.id)}
                  >
                    <RotateCcw className="size-3.5" /> Undo
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

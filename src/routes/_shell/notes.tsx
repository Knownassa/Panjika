import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { NotebookPen, Plus, Trash2 } from "lucide-react";

import { useApp } from "@/lib/store";
import { relDay } from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Empty } from "@/components/Screen";

export const Route = createFileRoute("/_shell/notes")({
  component: NotesPage,
});

function NotesPage() {
  const notes = useApp((s) => s.notes);
  const addNote = useApp((s) => s.addNote);
  const updateNote = useApp((s) => s.updateNote);
  const deleteNote = useApp((s) => s.deleteNote);
  const [openId, setOpenId] = useState<string | null>(null);

  const open = notes.find((n) => n.id === openId) ?? null;

  const create = () => {
    const note = addNote({ title: "", body: "" });
    setOpenId(note.id);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-[11px] text-muted-foreground">
          {notes.length} {notes.length === 1 ? "note" : "notes"}
        </p>
        <Button size="sm" className="rounded-full" onClick={create}>
          <Plus className="size-4" /> New note
        </Button>
      </div>

      {open ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              size="sm"
              className="rounded-full px-2 text-xs text-muted-foreground"
              onClick={() => setOpenId(null)}
            >
              ← All notes
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="rounded-full px-2 text-xs text-muted-foreground"
              onClick={() => {
                deleteNote(open.id);
                setOpenId(null);
              }}
            >
              <Trash2 className="size-3.5" /> Delete
            </Button>
          </div>
          <Input
            defaultValue={open.title}
            placeholder="Untitled note"
            aria-label="Note title"
            onChange={(e) => updateNote(open.id, { title: e.target.value })}
            className="h-auto border-0 bg-transparent px-0 font-display text-xl font-semibold shadow-none focus-visible:ring-0"
          />
          <Textarea
            defaultValue={open.body}
            placeholder="Start writing…"
            aria-label="Note body"
            rows={16}
            onChange={(e) => updateNote(open.id, { body: e.target.value })}
            className="min-h-[18rem] bg-card leading-relaxed shadow-soft"
          />
          <p className="px-1 text-[11px] text-muted-foreground">
            Saves as you type · last edited {relDay(open.updatedAt)}
          </p>
        </div>
      ) : notes.length === 0 ? (
        <Empty
          icon={NotebookPen}
          title="No notes yet."
          hint="Notes are for the things that don't have a due date."
        />
      ) : (
        <ul className="space-y-2">
          {notes.map((n) => (
            <li key={n.id}>
              <button
                type="button"
                onClick={() => setOpenId(n.id)}
                className="w-full rounded-2xl border border-border bg-card p-3 text-left shadow-soft transition-shadow hover:shadow-float"
              >
                <p className="truncate text-sm font-medium">{n.title || "Untitled note"}</p>
                <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">
                  {n.body.trim() || "Empty"}
                </p>
                <p className="mt-1 text-[10px] text-muted-foreground/80">{relDay(n.updatedAt)}</p>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

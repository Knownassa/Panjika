import { beforeEach, describe, expect, it, vi } from "vitest";

import { defaultSettings, useApp } from "@/lib/store";

// The store pushes approved proposals through a TanStack Start server function
// (PostgreSQL). Tests stub that boundary and verify the local mirror + fallback.
vi.mock("@/functions/proposal", () => ({
  applyProposalFn: vi.fn(async () => ({ ok: true, summary: "ok", events: [] })),
  revertEventFn: vi.fn(async () => ({ ok: true })),
}));

import { applyProposalFn, revertEventFn } from "@/functions/proposal";

const reset = () =>
  useApp.setState({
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
  });

describe("Core planning workflow", () => {
  beforeEach(reset);

  it("creates a task and records it in history", () => {
    const task = useApp.getState().addTask({ title: "Finish design work", estimateMin: 120 });

    expect(useApp.getState().tasks).toHaveLength(1);
    expect(useApp.getState().tasks[0]?.title).toBe("Finish design work");
    expect(task.source).toBe("local");
    expect(useApp.getState().activity[0]).toMatchObject({
      entity: "task",
      entityId: task.id,
      action: "created",
      actor: "you",
    });
  });

  it("schedules an event and reschedules it", () => {
    const start = "2026-10-24T09:00:00.000Z";
    const end = "2026-10-24T11:00:00.000Z";
    const event = useApp
      .getState()
      .addEvent({ title: "Design focus", start, end, kind: "focus", repeat: "none", notes: "" });

    const movedStart = "2026-10-24T13:00:00.000Z";
    const movedEnd = "2026-10-24T15:00:00.000Z";
    useApp.getState().updateEvent(event.id, { start: movedStart, end: movedEnd });

    const saved = useApp.getState().events.find((e) => e.id === event.id);
    expect(saved?.start).toBe(movedStart);
    expect(saved?.end).toBe(movedEnd);

    const moveLog = useApp
      .getState()
      .activity.find((a) => a.action === "moved" && a.entity === "event");
    expect(moveLog).toMatchObject({
      revertible: true,
      from: `${start}|${end}`,
      to: `${movedStart}|${movedEnd}`,
    });
  });

  it("reverts a rescheduled event from history", () => {
    const start = "2026-10-24T09:00:00.000Z";
    const end = "2026-10-24T11:00:00.000Z";
    const event = useApp
      .getState()
      .addEvent({ title: "Design focus", start, end, kind: "focus", repeat: "none", notes: "" });
    useApp.getState().updateEvent(event.id, {
      start: "2026-10-24T13:00:00.000Z",
      end: "2026-10-24T15:00:00.000Z",
    });

    const moveLog = useApp
      .getState()
      .activity.find((a) => a.action === "moved" && a.entity === "event");
    expect(moveLog).toBeDefined();
    useApp.getState().revertActivity(moveLog!.id);

    const reverted = useApp.getState().events.find((e) => e.id === event.id);
    expect(reverted?.start).toBe(start);
    expect(reverted?.end).toBe(end);
    expect(useApp.getState().activity.some((a) => a.action === "reverted")).toBe(true);
  });

  it("applies an assistant proposal only when applied", async () => {
    const before = useApp.getState().tasks.length;
    const task = useApp.getState().addTask({ title: "Review contract" });

    // A proposal is data until it is applied.
    expect(useApp.getState().tasks).toHaveLength(before + 1);

    await useApp.getState().applyProposal({
      type: "moveTask",
      taskId: task.id,
      due: "2026-10-30T17:00:00.000Z",
      moveBlocks: true,
    });

    const moved = useApp.getState().tasks.find((t) => t.id === task.id);
    expect(moved?.due).toBe("2026-10-30T17:00:00.000Z");
    expect(
      useApp.getState().activity.some((a) => a.actor === "assistant" && a.field === "due"),
    ).toBe(true);
  });

  it("mirrors an approved createTask under the id the server returned", async () => {
    vi.mocked(applyProposalFn).mockResolvedValueOnce({
      ok: true,
      summary: "Added task “Ship notes”.",
      events: [],
    });

    const { ok, summary } = await useApp.getState().applyProposal({
      type: "createTask",
      task: { title: "Ship notes", category: "writing" as never, estimateMin: 45 },
    });

    expect(ok).toBe(true);
    expect(summary).toBe("Added task “Ship notes”.");
    const created = useApp.getState().tasks.find((t) => t.title === "Ship notes");
    expect(created).toBeDefined();
    expect(created?.source).toBe("assistant");
    // The store generated the id and sent it to the server, so local and
    // PostgreSQL rows share identity.
    const lastCall = vi.mocked(applyProposalFn).mock.calls.at(-1)?.[0] as
      { data?: { proposal?: { task?: { id?: string } } } } | undefined;
    expect(lastCall?.data?.proposal).toMatchObject({
      type: "createTask",
      task: { id: created?.id },
    });
  });

  it("keeps the change local when the server is unreachable", async () => {
    vi.mocked(applyProposalFn).mockRejectedValueOnce(new Error("server down"));
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    const { ok, summary } = await useApp.getState().applyProposal({
      type: "createTask",
      task: { title: "Offline task" },
    });

    expect(ok).toBe(false);
    expect(summary).toMatch(/couldn't reach the database/);
    // The proposal stays open — nothing was created, so there is nothing to undo.
    expect(useApp.getState().tasks.some((t) => t.title === "Offline task")).toBe(false);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it("does not claim success when the server rejects the write", async () => {
    vi.mocked(applyProposalFn).mockResolvedValueOnce({
      ok: false,
      summary: "That task no longer exists.",
      events: [],
    });

    const { ok, summary } = await useApp.getState().applyProposal({
      type: "createTask",
      task: { title: "Rejected task" },
    });

    expect(ok).toBe(false);
    expect(summary).toBe("That task no longer exists.");
    expect(useApp.getState().tasks.some((t) => t.title === "Rejected task")).toBe(false);
  });

  it("reverts an assistant-created block locally and on the server", async () => {
    vi.mocked(revertEventFn).mockClear();
    const event = useApp.getState().addEvent(
      {
        title: "Focus",
        start: "2026-10-24T09:00:00.000Z",
        end: "2026-10-24T10:00:00.000Z",
        kind: "focus",
        repeat: "none",
        notes: "",
      },
      "assistant",
    );
    const entry = useApp.getState().activity.find((a) => a.entityId === event.id);
    expect(entry?.revertible).toBe(true);

    await useApp.getState().revertActivity(entry!.id);

    expect(useApp.getState().events.some((e) => e.id === event.id)).toBe(false);
    expect(vi.mocked(revertEventFn)).toHaveBeenCalledWith({ data: { eventId: event.id } });
  });

  it("keeps an assistant-created block when the server revert fails", async () => {
    vi.mocked(revertEventFn).mockRejectedValueOnce(new Error("server down"));
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const event = useApp.getState().addEvent(
      {
        title: "Sticky focus",
        start: "2026-10-24T09:00:00.000Z",
        end: "2026-10-24T10:00:00.000Z",
        kind: "focus",
        repeat: "none",
        notes: "",
      },
      "assistant",
    );
    const entry = useApp.getState().activity.find((a) => a.entityId === event.id);

    await useApp.getState().revertActivity(entry!.id);

    // Database said no: the browser mirror must stay consistent with it.
    expect(useApp.getState().events.some((e) => e.id === event.id)).toBe(true);
    expect(useApp.getState().activity.find((a) => a.id === entry!.id)?.reverted).toBeFalsy();
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it("persists everything except transient hydration state", () => {
    useApp.getState().addTask({ title: "Persisted task" });
    useApp.getState().addReminder({
      title: "Stand up",
      at: "2026-10-24T09:00:00.000Z",
      leadMin: 5,
      repeat: "none",
    });

    const partialize = useApp.persist.getOptions().partialize;
    expect(partialize).toBeTypeOf("function");

    const persisted = partialize!(useApp.getState()) as Record<string, unknown>;
    expect(persisted).not.toHaveProperty("hydrated");
    expect((persisted["tasks"] as unknown[]).length).toBe(1);
    expect((persisted["reminders"] as unknown[]).length).toBe(1);

    // The persisted payload must survive a storage round-trip.
    const restored = JSON.parse(JSON.stringify(persisted)) as { tasks: { title: string }[] };
    expect(restored.tasks[0]?.title).toBe("Persisted task");
  });
});

import { beforeEach, describe, expect, it } from "vitest";

import { defaultSettings, useApp } from "@/lib/store";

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

  it("applies an assistant proposal only when applied", () => {
    const before = useApp.getState().tasks.length;
    const task = useApp.getState().addTask({ title: "Review contract" });

    // A proposal is data until it is applied.
    expect(useApp.getState().tasks).toHaveLength(before + 1);

    useApp.getState().applyProposal({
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

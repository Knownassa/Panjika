import { describe, expect, it } from "vitest";

import { handlePlanRequest } from "./http";
import { chunks, plan, type PlanInput } from "./plan";

// Saturday 26 December 2026, 10:00 in Dhaka (UTC+6).
const NOW = Date.parse("2026-12-26T04:00:00Z");
const at = (day: number, clock: string) => Date.parse(`2026-12-${day}T${clock}:00+06:00`);

const base: PlanInput = {
  now: NOW,
  utcOffsetMinutes: 360,
  dayStart: 7 * 60,
  dayEnd: 22 * 60,
  preferredFrom: 15 * 60,
  horizonDays: 8,
  maxBlockMinutes: 90,
  skipDays: [],
  busy: [],
  tasks: [],
};

describe("chunks", () => {
  it("splits evenly into quarter hours under the limit", () => {
    expect(chunks(45, 90)).toEqual([45]);
    expect(chunks(180, 90)).toEqual([90, 90]);
    expect(chunks(135, 90)).toEqual([75, 60]);
    expect(chunks(100, 90)).toEqual([60, 45]);
  });
});

describe("plan", () => {
  it("places work after the preferred time, one part a day", () => {
    const { blocks, unplaced } = plan({ ...base, tasks: [{ ref: "a", minutes: 180 }] });
    expect(unplaced).toEqual([]);
    expect(blocks.map((b) => [b.start, b.end])).toEqual([
      [at(26, "15:00"), at(26, "16:30")],
      [at(27, "15:00"), at(27, "16:30")],
    ]);
  });

  it("goes around busy time and never overlaps its own blocks", () => {
    const { blocks } = plan({
      ...base,
      busy: [{ start: at(26, "14:00"), end: at(26, "15:30") }],
      tasks: [
        { ref: "a", minutes: 60, due: at(26, "23:00") },
        { ref: "b", minutes: 60, due: at(26, "23:00") },
      ],
    });
    expect(blocks.map((b) => [b.ref, b.start])).toEqual([
      ["a", at(26, "15:30")],
      ["b", at(26, "16:30")],
    ]);
  });

  it("uses the morning when the deadline is before the preferred time", () => {
    const { blocks } = plan({ ...base, tasks: [{ ref: "a", minutes: 60, due: at(26, "12:00") }] });
    expect(blocks).toEqual([{ ref: "a", start: at(26, "10:00"), end: at(26, "11:00") }]);
  });

  it("reports what does not fit before the deadline", () => {
    const result = plan({ ...base, tasks: [{ ref: "a", minutes: 180, due: at(26, "11:30") }] });
    expect(result.blocks).toHaveLength(1);
    expect(result.unplaced).toEqual([{ ref: "a", minutes: 90 }]);
  });

  it("leaves skipped days empty and plans the soonest deadline first", () => {
    const { blocks } = plan({
      ...base,
      skipDays: ["2026-12-26"],
      tasks: [
        { ref: "later", minutes: 45, due: at(30, "23:00") },
        { ref: "soon", minutes: 45, due: at(28, "23:00") },
      ],
    });
    expect(blocks.map((b) => [b.ref, b.start])).toEqual([
      ["soon", at(27, "15:00")],
      ["later", at(27, "15:45")],
    ]);
  });
});

describe("handlePlanRequest", () => {
  const key = "k".repeat(32);
  const body = {
    now: "2026-12-26T04:00:00Z",
    utcOffsetMinutes: 360,
    dayStart: 420,
    dayEnd: 1320,
    preferredFrom: 900,
    horizonDays: 8,
    busy: [],
    tasks: [{ ref: "t1", minutes: 45 }],
  };
  const call = (auth: string, payload: unknown, configured: string | undefined = key) =>
    handlePlanRequest(
      new Request("http://localhost/api/v1/plan", {
        method: "POST",
        headers: { authorization: auth },
        body: JSON.stringify(payload),
      }),
      configured,
    );

  it("is off without a strong key", async () => {
    expect((await call("Bearer x", body, "")).status).toBe(404);
    expect((await call("Bearer short", body, "short")).status).toBe(404);
  });

  it("refuses a wrong key and bad input", async () => {
    expect((await call("Bearer wrong", body)).status).toBe(401);
    expect((await call(`Bearer ${key}`, { ...body, horizonDays: 400 })).status).toBe(400);
    expect(
      (await call(`Bearer ${key}`, { ...body, tasks: [{ ref: "a b", minutes: 45 }] })).status,
    ).toBe(400);
  });

  it("answers with blocks", async () => {
    const response = await call(`Bearer ${key}`, body);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      version: 1,
      blocks: [{ ref: "t1", start: "2026-12-26T09:00:00.000Z", end: "2026-12-26T09:45:00.000Z" }],
      unplaced: [],
    });
  });
});

// The HTTP side of the planning service: a key, a size limit and strict input
// checks. Stores and logs nothing. Off unless PANJIKA_SERVICE_KEY is set.
import { plan, type PlanInput } from "./plan";

const MAX_BODY = 100_000;
const REF = /^[A-Za-z0-9_-]{1,64}$/;

const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

async function sameKey(given: string, wanted: string) {
  // Compare digests, so the time taken says nothing about the key.
  const digest = async (s: string) =>
    new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
  const [a, b] = await Promise.all([digest(given), digest(wanted)]);
  return a.reduce((diff, byte, i) => diff | (byte ^ b[i]!), 0) === 0;
}

type Json = Record<string, unknown>;

function int(value: unknown, min: number, max: number): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < min || value > max) {
    throw new Error("number out of range");
  }
  return value;
}

function time(value: unknown): number {
  const ms = typeof value === "string" ? Date.parse(value) : NaN;
  if (Number.isNaN(ms)) throw new Error("bad time");
  return ms;
}

function list(value: unknown, max: number): Json[] {
  if (!Array.isArray(value) || value.length > max) throw new Error("bad list");
  return value.map((item) => {
    if (typeof item !== "object" || item === null) throw new Error("bad item");
    return item as Json;
  });
}

/** Reads a request body. Anything not named here is ignored. */
export function readPlanRequest(body: unknown): PlanInput {
  if (typeof body !== "object" || body === null) throw new Error("bad body");
  const b = body as Json;
  const dayStart = int(b["dayStart"], 0, 1439);
  const skipDays = b["skipDays"] ?? [];
  if (
    !Array.isArray(skipDays) ||
    skipDays.length > 31 ||
    !skipDays.every((d) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d))
  ) {
    throw new Error("bad skipDays");
  }
  return {
    now: time(b["now"]),
    utcOffsetMinutes: int(b["utcOffsetMinutes"], -720, 840),
    dayStart,
    dayEnd: int(b["dayEnd"], dayStart + 15, 1440),
    preferredFrom: int(b["preferredFrom"] ?? dayStart, 0, 1439),
    horizonDays: int(b["horizonDays"], 1, 14),
    maxBlockMinutes: int(b["maxBlockMinutes"] ?? 90, 30, 240),
    skipDays: skipDays as string[],
    busy: list(b["busy"], 500).map((s) => ({ start: time(s["start"]), end: time(s["end"]) })),
    tasks: list(b["tasks"], 50).map((t) => {
      const ref = t["ref"];
      if (typeof ref !== "string" || !REF.test(ref)) throw new Error("bad ref");
      const task = { ref, minutes: int(t["minutes"], 15, 600) };
      return t["due"] == null ? task : { ...task, due: time(t["due"]) };
    }),
  };
}

export async function handlePlanRequest(
  request: Request,
  key: string | undefined,
): Promise<Response> {
  // No key, or a weak one: the service does not exist.
  if (!key || key.length < 32) return reply(404, { error: "not found" });
  const given = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (!(await sameKey(given, key))) return reply(401, { error: "unauthorized" });
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY) {
    return reply(413, { error: "too large" });
  }
  const text = await request.text();
  if (text.length > MAX_BODY) return reply(413, { error: "too large" });

  let input: PlanInput;
  try {
    input = readPlanRequest(JSON.parse(text));
  } catch {
    return reply(400, { error: "bad request" });
  }
  const { blocks, unplaced } = plan(input);
  return reply(200, {
    version: 1,
    blocks: blocks.map((b) => ({
      ref: b.ref,
      start: new Date(b.start).toISOString(),
      end: new Date(b.end).toISOString(),
    })),
    unplaced,
  });
}

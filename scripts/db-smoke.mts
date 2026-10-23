/**
 * Local PostgreSQL smoke test for the Drizzle schema.
 *
 * Run against a disposable local test database only:
 *   set -a; . ./.env.test.local; set +a
 *   node node_modules/tsx/dist/cli.mjs scripts/db-smoke.mts
 *
 * Asserts real persisted behaviour: inserts, reads, updates, referential
 * integrity, enum rejection and transaction rollback. Uses synthetic data.
 */
import { eq } from "drizzle-orm";

import { getDb, pool } from "../src/db/client.server";
import { activity, events, tasks, users } from "../src/db/schema";

let failures = 0;

function check(name: string, ok: boolean, detail = "") {
  if (ok) {
    console.log(`PASS ${name}`);
  } else {
    failures += 1;
    console.error(`FAIL ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

/** PostgreSQL error code, unwrapping Drizzle's error cause chain. */
function pgErrorCode(error: unknown): string | undefined {
  let current: unknown = error;
  for (let depth = 0; current && depth < 5; depth += 1) {
    const code = (current as { code?: unknown }).code;
    if (typeof code === "string") return code;
    current = (current as { cause?: unknown }).cause;
  }
  return undefined;
}

function firstLine(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  return message.split("\n")[0];
}

async function expectRejection(name: string, work: () => Promise<unknown>, code?: string) {
  try {
    await work();
    check(name, false, "expected an error but the write succeeded");
  } catch (error) {
    const actual = pgErrorCode(error);
    const ok = code ? actual === code : true;
    check(name, ok, `${firstLine(error)} (code=${actual ?? "none"})`);
  }
}

async function main() {
  const db = getDb();

  const connected = await db.execute<{ version: string }>("select version() as version");
  check("connects to PostgreSQL", Boolean(connected.rows[0]?.version?.includes("PostgreSQL")));

  // --- create -------------------------------------------------------------
  const [user] = await db
    .insert(users)
    .values({ name: "Smoke Test User", role: "developer", timezone: "UTC" })
    .returning();
  check("insert user returns an id", Boolean(user?.id));

  const [task] = await db
    .insert(tasks)
    .values({
      title: "Smoke: finish design work",
      category: "design",
      priority: 1,
      due: new Date().toISOString(),
      estimateMin: 120,
      notes: "synthetic fixture",
      userId: user!.id,
    })
    .returning();
  check("insert task returns defaults", task?.status === "todo" && task?.postponeCount === 0);

  // --- read ---------------------------------------------------------------
  const [found] = await db.select().from(tasks).where(eq(tasks.id, task!.id));
  check("reads the task back by id", found?.title === "Smoke: finish design work");

  // --- update -------------------------------------------------------------
  await db.update(tasks).set({ status: "done" }).where(eq(tasks.id, task!.id));
  const [updated] = await db.select().from(tasks).where(eq(tasks.id, task!.id));
  check("updates task status", updated?.status === "done");

  // --- referential integrity ---------------------------------------------
  const [event] = await db
    .insert(events)
    .values({
      title: "Smoke: focus block",
      start: new Date().toISOString(),
      end: new Date(Date.now() + 3_600_000).toISOString(),
      kind: "focus",
      taskId: task!.id,
      notes: "",
    })
    .returning();
  check("insert event linked to task", event?.taskId === task!.id);

  await db.insert(activity).values({
    at: new Date().toISOString(),
    entity: "task",
    entityId: task!.id,
    title: task!.title,
    action: "completed",
    actor: "you",
    revertible: true,
  });
  const history = await db.select().from(activity).where(eq(activity.entityId, task!.id));
  check("records activity history", history.length === 1 && history[0]?.action === "completed");

  const orphan = await db
    .insert(events)
    .values({
      title: "Smoke: orphan",
      start: new Date().toISOString(),
      end: new Date().toISOString(),
      kind: "event",
      taskId: "00000000-0000-0000-0000-000000000000",
      notes: "",
    })
    .returning()
    .catch(() => null);
  check("rejects event with unknown task_id", orphan === null);

  await expectRejection(
    "rejects task with unknown user_id",
    () => db.insert(tasks).values({ title: "orphan user", notes: "", userId: "00000000-0000-0000-0000-000000000000" }),
    "23503",
  );

  await expectRejection(
    "rejects invalid category enum value",
    () =>
      db.insert(tasks).values({
        title: "bad category",
        notes: "",
        // Deliberately outside the enum to prove the DB validates it.
        category: "not-a-category" as never,
      }),
    "22P02",
  );

  await expectRejection(
    "rejects task without required notes",
    () => db.insert(tasks).values({ title: "no notes" } as never),
    "23502",
  );

  // --- transaction rollback ----------------------------------------------
  const rollbackTitle = "Smoke: rolled back task";
  await db
    .transaction(async (tx) => {
      await tx.insert(tasks).values({ title: rollbackTitle, notes: "" });
      throw new Error("rollback on purpose");
    })
    .catch(() => undefined);
  const rolledBack = await db.select().from(tasks).where(eq(tasks.title, rollbackTitle));
  check("rolls back a failed transaction", rolledBack.length === 0);

  // --- cleanup ------------------------------------------------------------
  await expectRejection(
    "blocks deleting a user that still owns tasks",
    () => db.delete(users).where(eq(users.id, user!.id)),
    "23503",
  );
  await db.delete(activity).where(eq(activity.entityId, task!.id));
  await db.delete(events).where(eq(events.taskId, task!.id));
  await db.delete(tasks).where(eq(tasks.id, task!.id));
  await db.delete(users).where(eq(users.id, user!.id));
  const remaining = await db.select().from(tasks).where(eq(tasks.id, task!.id));
  check("deletes fixture rows", remaining.length === 0);

  await pool.end();
  console.log(failures === 0 ? "\nAll database smoke checks passed." : `\n${failures} check(s) failed.`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch(async (error) => {
  console.error(error);
  await pool.end().catch(() => undefined);
  process.exit(1);
});

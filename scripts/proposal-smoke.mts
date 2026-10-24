/**
 * F-006 integration test: the assistant proposal path against PostgreSQL.
 *
 * Run against the disposable local test database only:
 *   set -a; . ./.env.test.local; set +a
 *   node node_modules/tsx/dist/cli.mjs scripts/proposal-smoke.mts
 *
 * Exercises the exact functions applyProposalFn/revertEventFn call:
 * approve (all four proposal types), duplicate-approval protection,
 * transactional rollback, and revert — with synthetic fixtures.
 */
import { eq } from "drizzle-orm";

import { getDb, pool } from "../src/db/client.server";
import { activity, events, tasks, users } from "../src/db/schema";
import {
  applyAssistantProposal,
  ensureDevelopmentUser,
  revertScheduleChange,
  type AssistantProposalInput,
} from "../src/server/index";

let failures = 0;

function check(name: string, ok: boolean, detail = "") {
  if (ok) {
    console.log(`PASS ${name}`);
  } else {
    failures += 1;
    console.error(`FAIL ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

async function main() {
  const db = getDb();

  // --- development user resolution ---------------------------------------
  const user = await ensureDevelopmentUser(db);
  check("resolves (or creates) the development user", Boolean(user.id));
  const again = await ensureDevelopmentUser(db);
  check("development user resolution is stable", again.id === user.id);

  // --- approve: createTask ------------------------------------------------
  const taskId = crypto.randomUUID();
  const originalDue = "2026-10-28T17:00:00.000Z";
  const created = await applyAssistantProposal(db, user, {
    proposal: {
      type: "createTask",
      task: { id: taskId, title: "Smoke proposal task", due: originalDue },
    },
  });
  check("approve createTask returns ok", created.ok);
  check("approve createTask mirrors the client id", created.task?.id === taskId);

  const taskRow = await db.select().from(tasks).where(eq(tasks.id, taskId));
  check("createTask persisted to PostgreSQL", taskRow.length === 1);
  check("createTask row is assistant-sourced", taskRow[0]?.source === "assistant");

  const taskActivity = await db
    .select()
    .from(activity)
    .where(eq(activity.entityId, taskId));
  check(
    "createTask recorded revertible activity",
    taskActivity.length === 1 && taskActivity[0]?.revertible === true,
  );

  // --- duplicate approval does not duplicate rows -------------------------
  let duplicateError: unknown = null;
  try {
    await applyAssistantProposal(db, user, {
      proposal: {
        type: "createTask",
        task: { id: taskId, title: "Smoke proposal task", due: originalDue },
      },
    });
  } catch (error) {
    duplicateError = error;
  }
  const afterDuplicate = await db.select().from(tasks).where(eq(tasks.id, taskId));
  const dupActivity = await db.select().from(activity).where(eq(activity.entityId, taskId));
  check(
    "duplicate createTask approval creates no second row",
    afterDuplicate.length === 1 && dupActivity.length === 1,
    duplicateError ? "rejected by unique constraint (expected)" : "unexpectedly accepted",
  );

  // --- approve: createEvent with task snapshot ----------------------------
  const eventId = crypto.randomUUID();
  const blockStart = "2026-10-25T09:00:00.000Z";
  const blockEnd = "2026-10-25T10:30:00.000Z";
  const blocked = await applyAssistantProposal(db, user, {
    proposal: {
      type: "createEvent",
      event: {
        title: "Smoke focus",
        start: blockStart,
        end: blockEnd,
        kind: "focus",
        taskId,
        notes: "",
      },
    },
    taskSnapshot: {
      id: taskId,
      title: "Smoke proposal task",
      category: "design",
      priority: 2,
      status: "todo",
      due: null,
      estimateMin: 90,
      notes: "",
    },
    ids: { event: eventId },
  });
  check("approve createEvent returns ok", blocked.ok);
  const eventRow = await db.select().from(events).where(eq(events.id, eventId));
  check(
    "createEvent persisted under the client id, scoped to the user",
    eventRow.length === 1 && eventRow[0]?.userId === user.id,
  );

  // --- approve: moveTask --------------------------------------------------
  const newDue = "2026-10-30T17:00:00.000Z";
  const moved = await applyAssistantProposal(db, user, {
    proposal: { type: "moveTask", taskId, due: newDue, moveBlocks: true },
    taskSnapshot: {
      id: taskId,
      title: "Smoke proposal task",
      category: "design",
      priority: 2,
      status: "todo",
      due: newDue,
      estimateMin: 90,
      notes: "",
    },
  });
  check("approve moveTask returns ok", moved.ok);
  const movedTask = await db.select().from(tasks).where(eq(tasks.id, taskId));
  check("moveTask persisted the new due date", movedTask[0]?.due === newDue);
  const movedEvent = await db.select().from(events).where(eq(events.id, eventId));
  check(
    "moveTask shifted the linked focus block by the same delta",
    movedEvent[0]?.start === "2026-10-27T09:00:00.000Z",
    `start=${movedEvent[0]?.start}`,
  );

  // --- revert: the created block ------------------------------------------
  await revertScheduleChange(db, eventId);
  const revertedEvent = await db.select().from(events).where(eq(events.id, eventId));
  const revertedActivity = await db.select().from(activity).where(eq(activity.entityId, eventId));
  check("revert deletes the assistant-created block", revertedEvent.length === 0);
  check(
    "revert marks the activity entry reverted",
    revertedActivity[0]?.reverted === true && revertedActivity[0]?.action === "reverted",
  );

  // --- rejection: unknown task in moveTask --------------------------------
  const orphanMove = await applyAssistantProposal(db, user, {
    proposal: {
      type: "moveTask",
      taskId: "00000000-0000-0000-0000-000000000000",
      due: newDue,
      moveBlocks: false,
    },
  });
  check("moveTask on an unknown task reports failure", orphanMove.ok === false);

  // --- rejection: FK violation rolls the whole approval back ---------------
  let fkError: unknown = null;
  try {
    await applyAssistantProposal(db, user, {
      proposal: {
        type: "createEvent",
        event: {
          title: "Smoke orphan block",
          start: blockStart,
          end: blockEnd,
          kind: "focus",
          taskId: "00000000-0000-0000-0000-000000000000",
          notes: "",
        },
      },
    });
  } catch (error) {
    fkError = error;
  }
  const orphanRows = await db
    .select()
    .from(events)
    .where(eq(events.title, "Smoke orphan block"));
  check("FK violation rejects the approval and rolls back", fkError !== null && orphanRows.length === 0);

  // --- splitTask ----------------------------------------------------------
  const split = await applyAssistantProposal(db, user, {
    proposal: {
      type: "splitTask",
      taskId,
      blocks: [
        { start: "2026-10-26T09:00:00.000Z", end: "2026-10-26T09:45:00.000Z" },
        { start: "2026-10-26T10:00:00.000Z", end: "2026-10-26T10:45:00.000Z" },
      ],
    },
    taskSnapshot: {
      id: taskId,
      title: "Smoke proposal task",
      category: "design",
      priority: 2,
      status: "todo",
      due: newDue,
      estimateMin: 90,
      notes: "",
    },
  });
  check("approve splitTask returns two blocks", split.ok && split.events.length === 2);
  const splitRows = await db
    .select()
    .from(events)
    .where(eq(events.taskId, taskId));
  check(
    "splitTask persisted both focus blocks",
    splitRows.filter((e) => e.title.includes("part")).length === 2,
  );

  // --- cleanup ------------------------------------------------------------
  await db.delete(activity).where(eq(activity.entityId, taskId));
  await db.delete(activity).where(eq(activity.entityId, eventId));
  for (const row of splitRows) {
    await db.delete(activity).where(eq(activity.entityId, row.id));
  }
  await db.delete(events).where(eq(events.taskId, taskId));
  await db.delete(tasks).where(eq(tasks.id, taskId));
  const remaining = await db.select().from(tasks).where(eq(tasks.id, taskId));
  check("deletes fixture rows", remaining.length === 0);
  // The development user is shared state — keep it.
  await db.delete(users).where(eq(users.name, "Smoke Proposal User")).catch(() => undefined);

  await pool.end();
  console.log(failures === 0 ? "\nAll proposal smoke checks passed." : `\n${failures} check(s) failed.`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch(async (error) => {
  console.error(error);
  await pool.end().catch(() => undefined);
  process.exit(1);
});

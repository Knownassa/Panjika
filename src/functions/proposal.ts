// Server functions: the HTTP boundary between the browser store and PostgreSQL.
// TanStack Start compiles these into fetch endpoints; the handlers only run on
// the server, so Drizzle/pg never reach the client bundle. This file must live
// outside src/server/ — the import-protection config denies client imports of
// any server/ directory, and createServerFn modules are the sanctioned escape.
import { createServerFn } from "@tanstack/react-start";

import { getDb } from "../db/client.server";
import {
  applyAssistantProposal,
  ensureDevelopmentUser,
  revertScheduleChange,
  type AssistantProposalInput,
  type AssistantProposalResult,
} from "../server/index";

/** A hosted copy without a database keeps the whole plan in the visitor's browser. */
const hasDatabase = () => Boolean(process.env["DATABASE_URL_UNPOOLED"]);

/**
 * Apply one approved assistant proposal (task/event create, move, split) in a
 * single PostgreSQL transaction, scoped to the development user. The client
 * supplies ids so its IndexedDB mirror and the database rows stay identical.
 */
export const applyProposalFn = createServerFn({ method: "POST" })
  .validator((input: unknown): AssistantProposalInput => {
    if (typeof input !== "object" || input === null) {
      throw new Error("applyProposal: payload must be an object");
    }
    const { proposal, taskSnapshot, ids } = input as AssistantProposalInput;
    if (typeof proposal !== "object" || proposal === null) {
      throw new Error("applyProposal: missing proposal");
    }
    const type = (proposal as { type?: unknown }).type;
    if (!["createTask", "createEvent", "moveTask", "splitTask"].includes(String(type))) {
      throw new Error("applyProposal: unknown proposal type");
    }
    return { proposal, taskSnapshot, ids };
  })
  .handler(async ({ data }): Promise<AssistantProposalResult> => {
    // Nothing to write on the server: the browser applies the change itself.
    if (!hasDatabase()) return { ok: true, summary: "", events: [] };
    const db = getDb();
    const user = await ensureDevelopmentUser(db);
    return applyAssistantProposal(db, user, data);
  });

/**
 * Revert the most recent revertible activity entry for an assistant-created
 * event: deletes a created block or restores moved start/end, in one transaction.
 */
export const revertEventFn = createServerFn({ method: "POST" })
  .validator((input: unknown): { eventId: string } => {
    if (typeof input !== "object" || input === null) {
      throw new Error("revertEvent: payload must be an object");
    }
    const { eventId } = input as { eventId?: unknown };
    if (typeof eventId !== "string" || eventId.length === 0) {
      throw new Error("revertEvent: eventId must be a non-empty string");
    }
    return { eventId };
  })
  .handler(async ({ data }) => {
    if (!hasDatabase()) return { ok: true };
    const db = getDb();
    await ensureDevelopmentUser(db);
    await revertScheduleChange(db, data.eventId);
    return { ok: true };
  });

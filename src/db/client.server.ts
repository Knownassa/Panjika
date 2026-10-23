import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import * as schema from "./schema";

// Use the unpooled connection for migrations and direct server-side operations.
// Set it in an ignored env file (.env.local); never commit credentials.
const connectionString = process.env["DATABASE_URL_UNPOOLED"] ?? "";

if (!connectionString) {
  console.warn(
    "DATABASE_URL_UNPOOLED not set — Drizzle client initialized without a connection string. " +
      "Set it in your .env.local to enable PostgreSQL-backed persistence.\n" +
      "Expected format: postgresql://panjika_app:YOUR_PASSWORD@127.0.0.1:5432/panjika_dev",
  );
}

// pg pools connect lazily, so importing this module never opens a socket.
export const pool = new Pool({ connectionString });

export type DrizzleDB = NodePgDatabase<typeof schema>;

let queryDb: DrizzleDB | null = null;

/** Lazily create the typed Drizzle client bound to the pg pool. */
export function getDb(): DrizzleDB {
  queryDb ??= drizzle(pool, { schema });
  return queryDb;
}

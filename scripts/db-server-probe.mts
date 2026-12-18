import { getDb } from "../src/db/client.server";

const db = getDb();
const row = (await db.execute("select current_database() as db, current_user as user")).rows[0];
console.log("db probe:", row);

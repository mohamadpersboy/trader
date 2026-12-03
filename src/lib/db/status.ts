import "server-only";

import { connectDB } from "@/lib/db/connect";
import { describeError } from "@/lib/log";

/** Deliberately minimal: callers (and therefore the public) only learn up or down. */
export type DbStatus = { ok: boolean };

/**
 * Connects (if needed) and pings MongoDB. Never throws and never returns
 * error details; diagnostics go to the server log with URLs redacted.
 */
export async function getDbStatus(): Promise<DbStatus> {
  try {
    const mongoose = await connectDB();
    const db = mongoose.connection.db;
    if (!db) throw new Error("Database handle is not available.");

    await db.admin().ping();

    return { ok: true };
  } catch (error) {
    console.error(`[health] database check failed: ${describeError(error)}`);
    return { ok: false };
  }
}

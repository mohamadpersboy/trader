import "server-only";

import { connectDB } from "@/lib/db/connect";

export type DbStatus =
  { ok: true; name: string; host: string; latencyMs: number } | { ok: false; error: string };

/** Connects (if needed) and pings MongoDB. Never throws. */
export async function getDbStatus(): Promise<DbStatus> {
  try {
    const mongoose = await connectDB();
    const db = mongoose.connection.db;
    if (!db) throw new Error("Database handle is not available.");

    const startedAt = performance.now();
    await db.admin().ping();

    return {
      ok: true,
      name: mongoose.connection.name,
      host: mongoose.connection.host,
      latencyMs: Math.round(performance.now() - startedAt),
    };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Unknown database error",
    };
  }
}

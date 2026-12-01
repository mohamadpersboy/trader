import { connection } from "next/server";

import { getDbStatus } from "@/lib/db/status";

export async function GET() {
  await connection();

  const db = await getDbStatus();

  return Response.json({ status: db.ok ? "ok" : "degraded", db }, { status: db.ok ? 200 : 503 });
}

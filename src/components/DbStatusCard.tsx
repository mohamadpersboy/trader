import { connection } from "next/server";

import { getDbStatus } from "@/lib/db/status";

export function DbStatusFallback() {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-5 text-sm text-zinc-400">
      Checking database…
    </div>
  );
}

export async function DbStatusCard() {
  await connection();
  const status = await getDbStatus();

  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-5 text-left text-sm">
      <div className="flex items-center gap-2">
        <span
          aria-hidden
          className={`h-2.5 w-2.5 rounded-full ${status.ok ? "bg-emerald-400" : "bg-red-400"}`}
        />
        <span className="font-medium text-zinc-100">
          MongoDB {status.ok ? "connected" : "unavailable"}
        </span>
      </div>
      <p className="mt-2 font-mono text-xs text-zinc-400">
        {status.ok ? `${status.host} / ${status.name} · ${status.latencyMs} ms` : status.error}
      </p>
    </div>
  );
}

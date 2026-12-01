import { afterAll, describe, expect, it, vi } from "vitest";

import { disconnectDB } from "@/lib/db/connect";

// `connection()` only works inside a Next.js request scope.
vi.mock("next/server", () => ({ connection: async () => undefined }));

describe("GET /api/health", () => {
  afterAll(async () => {
    await disconnectDB();
  });

  it("returns 200 with db details when MongoDB is reachable", async () => {
    const { GET } = await import("@/app/api/health/route");
    const response = await GET();
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.status).toBe("ok");
    expect(json.db.ok).toBe(true);
  });
});

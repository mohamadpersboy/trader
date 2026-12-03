import { afterEach, describe, expect, it, vi } from "vitest";

import { disconnectDB } from "@/lib/db/connect";

// `connection()` only works inside a Next.js request scope.
vi.mock("next/server", () => ({ connection: async () => undefined }));

async function callHealth() {
  const { GET } = await import("@/app/api/health/route");
  const response = await GET();
  return { response, text: await response.text() };
}

describe("GET /api/health", () => {
  afterEach(async () => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    await disconnectDB();
  });

  it("returns 200 and a generic ok status when MongoDB is reachable", async () => {
    const { response, text } = await callHealth();

    expect(response.status).toBe(200);
    expect(JSON.parse(text)).toEqual({ status: "ok" });
  });

  it("returns 503 and a generic status when MongoDB is unreachable", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    await disconnectDB();
    // Nothing listens on port 1: a fast, deterministic local connection failure.
    vi.stubEnv("MONGODB_URI", "mongodb://127.0.0.1:1/trader_test");

    const { response, text } = await callHealth();

    expect(response.status).toBe(503);
    expect(JSON.parse(text)).toEqual({ status: "degraded" });
    expect(text).not.toMatch(/127\.0\.0\.1|trader_test|ECONNREFUSED|MongoServerSelectionError/);
  });

  it("stays predictable and safe when the connection configuration is invalid", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    await disconnectDB();
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("MONGODB_URI", "");

    const { response, text } = await callHealth();

    expect(response.status).toBe(503);
    expect(JSON.parse(text)).toEqual({ status: "degraded" });
    expect(text).not.toContain("MONGODB_URI");
  });
});

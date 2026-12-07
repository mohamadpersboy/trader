import { afterEach, describe, expect, it, vi } from "vitest";

// Simulates a driver error that carries a fake URI, host, user, password, db and path.
const FAKE_ERROR_MESSAGE =
  "connection to mongodb://fakeuser:fakepass@db.internal.example:27017/fakedb failed " +
  "(host db.internal.example) at /srv/app/node_modules/mongodb/lib/x.js:1:1";

vi.mock("next/server", () => ({ connection: async () => undefined }));
vi.mock("@/lib/db/connect", () => ({
  connectDB: async () => {
    throw new Error(FAKE_ERROR_MESSAGE);
  },
}));

describe("GET /api/health — error leakage", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("does not leak the internal error into the response", async () => {
    const logSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { GET } = await import("@/app/api/health/route");

    const response = await GET();
    const text = await response.text();

    expect(response.status).toBe(503);
    expect(JSON.parse(text)).toEqual({ status: "degraded" });
    for (const secret of [
      "fakeuser",
      "fakepass",
      "db.internal.example",
      "fakedb",
      "mongodb://",
      "/srv/app",
      "27017",
    ]) {
      expect(text).not.toContain(secret);
    }

    // Diagnostics are logged server-side, but never with the connection string or password.
    expect(logSpy).toHaveBeenCalled();
    const logged = logSpy.mock.calls.flat().join(" ");
    expect(logged).not.toContain("fakepass");
    expect(logged).not.toContain("fakeuser");
    expect(logged).not.toContain("mongodb://");
  });
});

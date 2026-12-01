import { afterEach, describe, expect, it, vi } from "vitest";

import { getMongoUri } from "@/lib/env";

describe("getMongoUri", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns MONGODB_URI when it is set", () => {
    vi.stubEnv("MONGODB_URI", "mongodb://example:27017/custom");
    expect(getMongoUri()).toBe("mongodb://example:27017/custom");
  });

  it("falls back to local MongoDB outside production", () => {
    vi.stubEnv("MONGODB_URI", "");
    vi.stubEnv("NODE_ENV", "development");
    expect(getMongoUri()).toBe("mongodb://127.0.0.1:27017/trader");
  });

  it("throws in production when MONGODB_URI is missing", () => {
    vi.stubEnv("MONGODB_URI", "");
    vi.stubEnv("NODE_ENV", "production");
    expect(() => getMongoUri()).toThrow(/MONGODB_URI/);
  });
});

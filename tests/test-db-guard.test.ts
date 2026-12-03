import type { Connection } from "mongoose";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  assertConnectedToTestDatabase,
  assertSafeTestMongoUri,
  clearTestCollections,
  UnsafeTestDatabaseError,
} from "./helpers/test-db-guard";

const OK_URI = "mongodb://127.0.0.1:27017/trader_test";

describe("assertSafeTestMongoUri", () => {
  it("accepts the local test database URI", () => {
    expect(assertSafeTestMongoUri(OK_URI)).toBe(OK_URI);
    expect(assertSafeTestMongoUri("mongodb://localhost:27017/trader_test")).toBe(
      "mongodb://localhost:27017/trader_test",
    );
  });

  it.each([undefined, "", "   "])("rejects a missing test URI (%j)", (value) => {
    expect(() => assertSafeTestMongoUri(value)).toThrow(UnsafeTestDatabaseError);
  });

  it.each(["not a uri", "mongodb://", "mongodb://127.0.0.1:notaport/trader_test", "://x"])(
    "rejects a malformed URI (%s)",
    (value) => {
      expect(() => assertSafeTestMongoUri(value)).toThrow(UnsafeTestDatabaseError);
    },
  );

  it.each([
    "mongodb://127.0.0.1:27017/trader",
    "mongodb://127.0.0.1:27017/",
    "mongodb://127.0.0.1:27017",
    "mongodb://127.0.0.1:27017/trader_test_2",
    "mongodb://127.0.0.1:27017/my_test",
    "mongodb://127.0.0.1:27017/Trader_Test",
    "mongodb://127.0.0.1:27017/trader_test/extra",
  ])("rejects the wrong database name (%s)", (value) => {
    expect(() => assertSafeTestMongoUri(value)).toThrow(/database name/);
  });

  it.each([
    "mongodb://db.example.com:27017/trader_test",
    "mongodb://10.0.0.5:27017/trader_test",
    "mongodb://0.0.0.0:27017/trader_test",
    "mongodb://127.0.0.1,db.example.com/trader_test",
    "mongodb://127.0.0.1:27017@db.example.com/trader_test",
    "mongodb+srv://cluster.example.com/trader_test",
  ])("rejects a remote or unapproved host (%s)", (value) => {
    expect(() => assertSafeTestMongoUri(value)).toThrow(UnsafeTestDatabaseError);
  });

  it("never puts the URI or its credentials into the error message", () => {
    const secretUri = "mongodb://fakeuser:fakepass@db.example.com:27017/trader_test";

    let message = "";
    try {
      assertSafeTestMongoUri(secretUri);
    } catch (error) {
      message = (error as Error).message;
    }

    expect(message).not.toBe("");
    expect(message).not.toContain("fakeuser");
    expect(message).not.toContain("fakepass");
    expect(message).not.toContain("db.example.com");
  });
});

describe("test setup (no fallback to the application database)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("refuses to start when MONGODB_URI_TEST is missing, even if MONGODB_URI is set", async () => {
    vi.stubEnv("MONGODB_URI_TEST", undefined);
    vi.stubEnv("MONGODB_URI", "mongodb://127.0.0.1:27017/trader");
    vi.resetModules();

    // resetModules() yields a fresh error class, so match on name/message, not instanceof.
    await expect(import("./helpers/setup")).rejects.toMatchObject({
      name: "UnsafeTestDatabaseError",
      message: expect.stringContaining("MONGODB_URI_TEST is not set"),
    });
    expect(process.env.MONGODB_URI).toBe("mongodb://127.0.0.1:27017/trader");
  });

  it("points MONGODB_URI at the validated test database", async () => {
    vi.stubEnv("MONGODB_URI_TEST", OK_URI);
    vi.stubEnv("MONGODB_URI", "mongodb://127.0.0.1:27017/trader");
    vi.resetModules();

    await import("./helpers/setup");
    expect(process.env.MONGODB_URI).toBe(OK_URI);
  });
});

function fakeConnection(name: string, host: string) {
  const deleteMany = vi.fn(async () => ({}));
  const connection = { name, host, collections: { notes: { deleteMany } } };
  return { connection: connection as unknown as Connection, deleteMany };
}

describe("destructive cleanup protection", () => {
  it("clears collections only on the validated test database", async () => {
    const { connection, deleteMany } = fakeConnection("trader_test", "127.0.0.1");

    await clearTestCollections(connection);

    expect(deleteMany).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["trader", "127.0.0.1"],
    ["trader_test_2", "127.0.0.1"],
    ["trader_test", "db.example.com"],
  ])("refuses to clean %s on %s and deletes nothing", async (name, host) => {
    const { connection, deleteMany } = fakeConnection(name, host);

    await expect(clearTestCollections(connection)).rejects.toThrow(UnsafeTestDatabaseError);
    expect(() => assertConnectedToTestDatabase(connection)).toThrow(UnsafeTestDatabaseError);
    expect(deleteMany).not.toHaveBeenCalled();
  });
});

import type { Connection } from "mongoose";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  ALLOWED_TEST_PORT,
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

  it("accepts the approved port, explicit or omitted (driver default is 27017)", () => {
    expect(ALLOWED_TEST_PORT).toBe(27017);
    for (const uri of [
      "mongodb://127.0.0.1:27017/trader_test",
      "mongodb://localhost:27017/trader_test",
      "mongodb://127.0.0.1/trader_test",
      "mongodb://localhost/trader_test",
    ]) {
      expect(assertSafeTestMongoUri(uri)).toBe(uri);
    }
  });

  it.each([
    "mongodb://127.0.0.1:27018/trader_test",
    "mongodb://localhost:9999/trader_test",
    "mongodb://127.0.0.1:1/trader_test",
    "mongodb://127.0.0.1:0/trader_test",
    "mongodb://127.0.0.1:270170/trader_test",
    "mongodb://127.0.0.1:27017:27018/trader_test",
  ])("rejects any other port (%s)", (value) => {
    expect(() => assertSafeTestMongoUri(value)).toThrow(UnsafeTestDatabaseError);
  });

  it("rejects a wrong port with a port-specific reason", () => {
    expect(() => assertSafeTestMongoUri("mongodb://127.0.0.1:27018/trader_test")).toThrow(
      /port must be exactly 27017/,
    );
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

type FakeCollectionInfo = { name: string; type?: string };

const DEFAULT_COLLECTIONS: FakeCollectionInfo[] = [
  { name: "notes", type: "collection" }, // registered with Mongoose
  { name: "unregistered_raw", type: "collection" }, // created behind Mongoose's back
  { name: "system.views", type: "collection" },
  { name: "system.profile", type: "collection" },
  { name: "some_view", type: "view" },
];

function fakeConnection(
  overrides: { name?: string; host?: string; port?: number; dbName?: string; db?: null } = {},
) {
  const deleted: string[] = [];
  const listCollections = vi.fn<
    (filter?: object, options?: object) => { toArray: () => Promise<FakeCollectionInfo[]> }
  >(() => ({ toArray: async () => DEFAULT_COLLECTIONS }));
  const collection = vi.fn((name: string) => ({
    deleteMany: async (filter: object) => {
      expect(filter).toEqual({});
      deleted.push(name);
      return {};
    },
  }));
  const db =
    overrides.db === null
      ? undefined
      : { databaseName: overrides.dbName ?? "trader_test", listCollections, collection };
  const connection = {
    name: overrides.name ?? "trader_test",
    host: overrides.host ?? "127.0.0.1",
    port: "port" in overrides ? overrides.port : 27017,
    db,
  };
  return { connection: connection as unknown as Connection, deleted, listCollections, collection };
}

describe("destructive cleanup protection", () => {
  it("clears every real non-system collection, registered or not, and nothing else", async () => {
    const { connection, deleted, listCollections } = fakeConnection();

    await clearTestCollections(connection);

    expect(deleted.sort()).toEqual(["notes", "unregistered_raw"]);
    // Enumerates what really exists in the database (not connection.collections) ...
    expect(listCollections).toHaveBeenCalledWith({ type: "collection" }, { nameOnly: true });
    // ... and never touches system.* collections or views.
    expect(deleted).not.toContain("system.views");
    expect(deleted).not.toContain("system.profile");
    expect(deleted).not.toContain("some_view");
  });

  it.each([
    ["wrong connection name", { name: "trader" }],
    ["wrong database handle name", { dbName: "trader" }],
    ["unapproved host", { host: "db.example.com" }],
    ["unapproved port", { port: 27018 }],
    ["missing port", { port: undefined as unknown as number, host: "127.0.0.1" }],
    ["missing database handle", { db: null }],
  ])("refuses to clean up on %s before listing or deleting anything", async (_label, override) => {
    const { connection, deleted, listCollections, collection } = fakeConnection(override);

    await expect(clearTestCollections(connection)).rejects.toThrow(UnsafeTestDatabaseError);

    expect(listCollections).not.toHaveBeenCalled();
    expect(collection).not.toHaveBeenCalled();
    expect(deleted).toEqual([]);
  });
});

describe("assertConnectedToTestDatabase", () => {
  it("accepts only the exact test database, host and port", () => {
    expect(() =>
      assertConnectedToTestDatabase({ name: "trader_test", host: "127.0.0.1", port: 27017 }),
    ).not.toThrow();
    expect(() =>
      assertConnectedToTestDatabase({ name: "trader_test", host: "localhost", port: 27017 }),
    ).not.toThrow();
  });

  it.each([
    [{ name: "trader", host: "127.0.0.1", port: 27017 }],
    [{ name: "trader_test", host: "db.example.com", port: 27017 }],
    [{ name: "trader_test", host: "127.0.0.1", port: 27018 }],
    [{ name: "trader_test", host: "127.0.0.1", port: 9999 }],
    [{ name: "trader_test", host: "127.0.0.1", port: undefined as unknown as number }],
  ])("rejects an unsafe live connection (%j)", (connection) => {
    expect(() => assertConnectedToTestDatabase(connection)).toThrow(UnsafeTestDatabaseError);
  });
});

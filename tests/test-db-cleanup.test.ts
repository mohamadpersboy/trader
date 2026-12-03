import mongoose from "mongoose";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { connectDB, disconnectDB } from "@/lib/db/connect";
import { Note } from "@/models/Note";

import { assertConnectedToTestDatabase, clearTestCollections } from "./helpers/test-db-guard";

// Real MongoDB integration test of the cleanup helper (validated trader_test database only).
const UNREGISTERED_A = "cleanup_check_unregistered_a";
const UNREGISTERED_B = "cleanup_check_unregistered_b";

describe("clearTestCollections (real MongoDB)", () => {
  beforeAll(async () => {
    await connectDB();
    // Fail closed before any write if the live connection is not the test database.
    assertConnectedToTestDatabase(mongoose.connection);
  });

  afterAll(async () => {
    await clearTestCollections(mongoose.connection);
    await disconnectDB();
  });

  it("empties registered and unregistered collections without dropping them", async () => {
    const db = mongoose.connection.db;
    if (!db) throw new Error("no database handle");

    await Note.create({ title: "registered" });
    await db.collection(UNREGISTERED_A).insertOne({ x: 1 });
    await db.collection(UNREGISTERED_B).insertMany([{ y: 1 }, { y: 2 }]);

    expect(Object.keys(mongoose.connection.collections)).not.toContain(UNREGISTERED_A);
    expect(await Note.countDocuments()).toBe(1);
    expect(await db.collection(UNREGISTERED_A).countDocuments()).toBe(1);
    expect(await db.collection(UNREGISTERED_B).countDocuments()).toBe(2);

    await clearTestCollections(mongoose.connection);

    expect(await Note.countDocuments()).toBe(0);
    expect(await db.collection(UNREGISTERED_A).countDocuments()).toBe(0);
    expect(await db.collection(UNREGISTERED_B).countDocuments()).toBe(0);

    // Documents are removed, but the collections themselves still exist (no drop).
    const names = (await db.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name);
    expect(names).toEqual(expect.arrayContaining([UNREGISTERED_A, UNREGISTERED_B, "notes"]));
  });
});

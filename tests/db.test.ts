import mongoose from "mongoose";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { connectDB, disconnectDB } from "@/lib/db/connect";
import { getDbStatus } from "@/lib/db/status";
import { Note } from "@/models/Note";

import { assertConnectedToTestDatabase, clearTestCollections } from "./helpers/test-db-guard";

describe("connectDB (local MongoDB)", () => {
  beforeAll(async () => {
    await connectDB();
    // Fail closed before any write if the live connection is not the test database.
    assertConnectedToTestDatabase(mongoose.connection);
  });

  afterAll(async () => {
    await clearTestCollections(mongoose.connection);
    await disconnectDB();
  });

  it("connects and reuses the same connection", async () => {
    const first = await connectDB();
    const second = await connectDB();

    expect(first).toBe(second);
    expect(mongoose.connection.readyState).toBe(1);
  });

  it("shares one in-flight connection across concurrent calls", async () => {
    await disconnectDB();
    const [a, b, c] = await Promise.all([connectDB(), connectDB(), connectDB()]);

    expect(a).toBe(b);
    expect(b).toBe(c);
  });

  it("reports a healthy status", async () => {
    const status = await getDbStatus();

    expect(status).toEqual({ ok: true });
  });

  it("creates and reads a document through a model", async () => {
    const created = await Note.create({ title: "  hello  ", body: "world" });
    const found = await Note.findById(created._id).lean();

    expect(found?.title).toBe("hello");
    expect(found?.body).toBe("world");
    expect(found?.createdAt).toBeInstanceOf(Date);
  });

  it("validates required fields", async () => {
    await expect(Note.create({ body: "no title" })).rejects.toThrow(/title/);
  });
});

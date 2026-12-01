import "server-only";

import mongoose, { type Mongoose } from "mongoose";

import { getMongoUri } from "@/lib/env";

type MongooseCache = {
  conn: Mongoose | null;
  promise: Promise<Mongoose> | null;
};

declare global {
  var __mongooseCache: MongooseCache | undefined;
}

/**
 * The cache lives on `globalThis` so it survives hot reloads in development
 * and is shared by every route handler / server component in one runtime.
 */
const cache: MongooseCache = (globalThis.__mongooseCache ??= {
  conn: null,
  promise: null,
});

/**
 * Returns a shared Mongoose connection, creating it on first use.
 * Safe to call from any server code (route handlers, server components,
 * server actions). Never import this from a Client Component.
 */
export async function connectDB(): Promise<Mongoose> {
  if (cache.conn && mongoose.connection.readyState === 1) {
    return cache.conn;
  }

  if (!cache.promise) {
    cache.promise = mongoose
      .connect(getMongoUri(), {
        bufferCommands: false,
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5_000,
      })
      .catch((error: unknown) => {
        // Allow the next call to retry instead of caching a rejected promise.
        cache.promise = null;
        throw error;
      });
  }

  cache.conn = await cache.promise;
  return cache.conn;
}

/** Closes the shared connection and clears the cache (tests / graceful shutdown). */
export async function disconnectDB(): Promise<void> {
  cache.conn = null;
  cache.promise = null;
  await mongoose.disconnect();
}

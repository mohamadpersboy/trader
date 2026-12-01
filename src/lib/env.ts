const DEFAULT_LOCAL_URI = "mongodb://127.0.0.1:27017/trader";

/**
 * Returns the MongoDB connection string.
 * - Development/test: falls back to the local MongoDB instance.
 * - Production: MONGODB_URI is mandatory.
 */
export function getMongoUri(): string {
  const uri = process.env.MONGODB_URI?.trim();

  if (uri) return uri;

  if (process.env.NODE_ENV === "production") {
    throw new Error("MONGODB_URI is not defined. Set it in your environment.");
  }

  return DEFAULT_LOCAL_URI;
}

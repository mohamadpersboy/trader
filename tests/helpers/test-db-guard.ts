import type { Connection } from "mongoose";

/** The only database the test suite may ever connect to or modify. */
export const TEST_DB_NAME = "trader_test";

/**
 * The only hosts the test suite may connect to. Do not broaden this list to
 * arbitrary hosts. If CI ever needs another hostname, verify the real CI
 * connection first and add that single hostname here explicitly.
 */
export const ALLOWED_TEST_HOSTS: readonly string[] = ["127.0.0.1", "localhost"];

/**
 * Thrown when the test database configuration is unsafe or ambiguous.
 * Messages never contain the offending URI because it may hold credentials.
 */
export class UnsafeTestDatabaseError extends Error {
  constructor(reason: string) {
    super(`Unsafe test database configuration: ${reason}`);
    this.name = "UnsafeTestDatabaseError";
  }
}

function isAllowedHost(host: string | undefined): boolean {
  return host !== undefined && ALLOWED_TEST_HOSTS.includes(host.toLowerCase());
}

/**
 * Validates the explicit test connection string (`MONGODB_URI_TEST`) and
 * returns it unchanged. Fail-closed: anything missing, malformed, remote or
 * pointing at another database is rejected. There is intentionally no bypass.
 */
export function assertSafeTestMongoUri(rawUri: string | undefined): string {
  const uri = rawUri?.trim();

  if (!uri) {
    throw new UnsafeTestDatabaseError(
      `MONGODB_URI_TEST is not set. Example: MONGODB_URI_TEST=mongodb://127.0.0.1:27017/${TEST_DB_NAME}`,
    );
  }

  let parsed: URL;
  try {
    parsed = new URL(uri);
  } catch {
    throw new UnsafeTestDatabaseError("MONGODB_URI_TEST is not a valid URI.");
  }

  if (parsed.protocol !== "mongodb:") {
    throw new UnsafeTestDatabaseError("only plain mongodb:// URIs are allowed.");
  }

  // Multi-host lists parse as one odd hostname and fail this exact allowlist.
  if (!isAllowedHost(parsed.hostname)) {
    throw new UnsafeTestDatabaseError(
      `host is not allowed (allowed: ${ALLOWED_TEST_HOSTS.join(", ")}).`,
    );
  }

  if (parsed.pathname !== `/${TEST_DB_NAME}`) {
    throw new UnsafeTestDatabaseError(`database name must be exactly "${TEST_DB_NAME}".`);
  }

  return uri;
}

/** Re-checks the live connection right before anything destructive happens. */
export function assertConnectedToTestDatabase(connection: Pick<Connection, "name" | "host">): void {
  if (connection.name !== TEST_DB_NAME) {
    throw new UnsafeTestDatabaseError(
      `connected database must be exactly "${TEST_DB_NAME}"; refusing to clean up.`,
    );
  }
  if (!isAllowedHost(connection.host)) {
    throw new UnsafeTestDatabaseError("connected host is not allowed; refusing to clean up.");
  }
}

/**
 * Removes all documents from every collection of the validated test database.
 * The connection is verified first; on failure nothing is touched.
 * Collections and indexes are kept (no dropDatabase).
 */
export async function clearTestCollections(connection: Connection): Promise<void> {
  assertConnectedToTestDatabase(connection);

  for (const collection of Object.values(connection.collections)) {
    await collection.deleteMany({});
  }
}

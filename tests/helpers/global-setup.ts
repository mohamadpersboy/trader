import { assertSafeTestMongoUri } from "./test-db-guard";

/** Runs once before any test file: an unsafe configuration aborts the whole run. */
export default function globalSetup(): void {
  assertSafeTestMongoUri(process.env.MONGODB_URI_TEST);
}

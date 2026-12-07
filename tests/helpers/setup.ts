import { assertSafeTestMongoUri } from "./test-db-guard";

// Tests only ever use the explicitly configured, validated test database.
// There is deliberately NO fallback to MONGODB_URI or any default URI.
process.env.MONGODB_URI = assertSafeTestMongoUri(process.env.MONGODB_URI_TEST);

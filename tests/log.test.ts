import { describe, expect, it } from "vitest";

import { describeError, redactSecrets } from "@/lib/log";

describe("redactSecrets", () => {
  it.each([
    [
      "plain URI",
      "failed: mongodb://alice:Sup3rSecretPw@db.internal:27017/app?authSource=admin ok",
    ],
    ["srv URI", "failed: mongodb+srv://alice:Sup3rSecretPw@cluster0.example.net/app"],
    ["uppercase scheme", "failed: MONGODB://alice:Sup3rSecretPw@h/app"],
    ["password with a space", "failed: mongodb://alice:Sup3rSecret Pw@h/app is bad"],
    ["password with a single quote", "failed: mongodb://alice:Sup3r'SecretPw@h/app is bad"],
    ["password with a double quote and space", 'failed: mongodb://alice:Sup3r"Sec retPw@h/app'],
    ["password containing @ and :", "failed: mongodb://alice:Sup3r@Secret:Pw@h/app"],
    ["quoted URI", 'failed: "mongodb://alice:Sup3rSecretPw@h/app" is bad'],
    ["two URIs on one line", "a mongodb://h1/x then b mongodb://alice:Sup3rSecret Pw@h2/y done"],
  ])("removes every part of the password (%s)", (_label, message) => {
    const redacted = redactSecrets(message);

    expect(redacted).toContain("[redacted-url]");
    for (const fragment of ["Sup3r", "SecretPw", "Secret", "Pw@", "alice", "Sec retPw", "retPw"]) {
      expect(redacted).not.toContain(fragment);
    }
    expect(redacted).not.toMatch(/mongodb(\+srv)?:\/\//i);
  });

  it("redacts URL-like strings of other schemes too", () => {
    expect(redactSecrets("cache redis://bob:hunter 2@cache.internal:6379/0 down")).toBe(
      "cache [redacted-url] down",
    );
  });

  it("redacts scheme-less user:password@host credentials", () => {
    const redacted = redactSecrets("auth failed for alice:Sup3rSecretPw@db.internal");

    expect(redacted).toBe("auth failed for [redacted-credentials]");
  });

  it("keeps unrelated diagnostic information", () => {
    for (const message of [
      "connect ECONNREFUSED 127.0.0.1:27017",
      "Server selection timed out after 5000 ms",
      "Authentication failed for user alice_admin on database app",
      "Server selection timed out after 5000 ms, contact admin@example.com",
    ]) {
      expect(redactSecrets(message)).toBe(message);
    }
  });

  it("keeps the text around a redacted URI", () => {
    expect(redactSecrets("connect failed for mongodb://u:p w@h/db after 3 retries")).toBe(
      "connect failed for [redacted-url] after 3 retries",
    );
  });
});

describe("describeError", () => {
  it("names the error and redacts credentials in its message", () => {
    const error = new Error("cannot reach mongodb://alice:Sup3rSecret Pw@h/app after ECONNREFUSED");
    error.name = "MongoNetworkError";

    const described = describeError(error);

    expect(described).toBe("MongoNetworkError: cannot reach [redacted-url] after ECONNREFUSED");
    expect(described).not.toContain("Sup3r");
  });

  it("does not print non-Error values (they could contain anything)", () => {
    expect(describeError("mongodb://alice:Sup3rSecretPw@h/app")).toBe("Non-Error value thrown");
    expect(describeError({ uri: "x" })).toBe("Non-Error value thrown");
  });
});

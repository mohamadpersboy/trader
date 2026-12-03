/** Matches anything URL-shaped (e.g. mongodb://user:pass@host/db) so it never reaches logs. */
const URL_PATTERN = /[a-z][a-z0-9+.-]*:\/\/[^\s'"]+/gi;

export function redactSecrets(text: string): string {
  return text.replace(URL_PATTERN, "[redacted-url]");
}

/** One-line, credential-free description of an error for server logs (no stack trace). */
export function describeError(error: unknown): string {
  if (error instanceof Error) return `${error.name}: ${redactSecrets(error.message)}`;
  return "Non-Error value thrown";
}

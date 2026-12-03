/**
 * Anything URL-shaped, e.g. mongodb://user:pass@host/db.
 * The optional first group swallows user info up to the LAST "@" before the first "/" on
 * the same line, so passwords containing spaces, quotes or "@" cannot be left behind
 * (the plain `[^\s'"]*` tail alone would stop at the first space or quote).
 * Trade-off: if a credential-less URL is followed on the same line by an "@" before any
 * "/", the text in between is redacted as well. That errs on the side of secrecy.
 */
const URL_PATTERN = /[a-z][a-z0-9+.-]*:\/\/(?:[^/\n]*@)?[^\s'"]*/gi;

/** Scheme-less credentials such as "alice:secret@host". */
const USERINFO_PATTERN = /[^\s:/@'"]+:[^\s/@'"]+@[^\s'"]+/g;

export function redactSecrets(text: string): string {
  return text
    .replace(URL_PATTERN, "[redacted-url]")
    .replace(USERINFO_PATTERN, "[redacted-credentials]");
}

/** One-line, credential-free description of an error for server logs (no stack trace). */
export function describeError(error: unknown): string {
  if (error instanceof Error) return `${error.name}: ${redactSecrets(error.message)}`;
  return "Non-Error value thrown";
}

/**
 * input-errors.ts — error vocabulary, message templates and errno
 * classification for `spec-kitty-profile` manifest input diagnostics (#236).
 *
 * This module imports nothing (NFR-003): it is pure data and pure functions,
 * so the adapter and the CLI can both depend on it without a cycle. All
 * message text lives here (one template owner); callers only render it.
 */

export type SkProfilePathField = "profilesDir" | "schemaPath" | "doctrineRoot";

/** FR-013 shape-check order; matches the resolve order in `manifest.ts`. */
export const SK_PROFILE_PATH_FIELDS: readonly SkProfilePathField[] = [
  "profilesDir",
  "schemaPath",
  "doctrineRoot",
];

export type SkProfileFoundType =
  | "missing"
  | "null"
  | "number"
  | "boolean"
  | "list"
  | "mapping"
  | "blank string";

export type SkProfileRootType = "empty or null document" | "number" | "boolean" | "string" | "list";

export type SkProfileUnavailableReason =
  | "absent"
  | "not-a-directory"
  | "is-a-directory"
  | "unreadable";

/** Where a native filesystem call failed; see `classifyFsError`. */
export type SkProfileFsSite = "file" | "dir-list" | "root-stat";

/** INVALID-FIELD / INVALID-ROOT: complete message, never echoes the value. */
export class SkProfileManifestInputError extends Error {
  readonly field: SkProfilePathField | "(root)";

  constructor(field: SkProfilePathField | "(root)", message: string) {
    super(message);
    this.name = "SkProfileManifestInputError";
    this.field = field;
  }
}

/** UNAVAILABLE: the default message names the field and never a path. */
export class SkProfilePathUnavailableError extends Error {
  readonly field: SkProfilePathField;
  readonly reason: SkProfileUnavailableReason;

  constructor(
    field: SkProfilePathField,
    reason: SkProfileUnavailableReason,
    options?: { cause?: unknown }
  ) {
    super(unavailableMessage(field, reason), options);
    this.name = "SkProfilePathUnavailableError";
    this.field = field;
    this.reason = reason;
  }
}

/** DIGEST: the default message carries no path. */
export class SkProfileSchemaDigestError extends Error {
  readonly field = "schemaPath" as const;
  readonly digest: string;
  readonly schemaSha: string;

  constructor(digest: string, schemaSha: string, options?: { cause?: unknown }) {
    super(digestMismatchMessage(digest, schemaSha), options);
    this.name = "SkProfileSchemaDigestError";
    this.digest = digest;
    this.schemaSha = schemaSha;
  }
}

export function invalidFieldMessage(field: SkProfilePathField, found: SkProfileFoundType): string {
  return `spec-kitty-profile manifest: field "${field}" must be a non-empty path string (found: ${found})`;
}

export function invalidRootMessage(found: SkProfileRootType): string {
  return `spec-kitty-profile manifest: the manifest root must be a mapping (found: ${found})`;
}

const UNAVAILABLE_TEXT: Record<SkProfileUnavailableReason, string> = {
  absent: "does not exist",
  "not-a-directory": "is not a directory",
  "is-a-directory": "is a directory, not a file",
  unreadable: "cannot be read",
};

/** `shown` is the caller's already-rendered display value (quotes included); omit it for the pathless default. */
export function unavailableMessage(
  field: SkProfilePathField,
  reason: SkProfileUnavailableReason,
  shown?: string
): string {
  const path = shown === undefined ? "path" : `path ${shown}`;
  return `spec-kitty-profile manifest: field "${field}" ${path} is unavailable: ${UNAVAILABLE_TEXT[reason]}`;
}

/** With `shown`: the CLI line (run-failed prefix, `at <shown>`); without: the pathless library message. */
export function digestMismatchMessage(digest: string, schemaSha: string, shown?: string): string {
  const tail = `SHA-256 ${digest} is not trusted for ${schemaSha}`;
  return shown === undefined
    ? `schema digest mismatch: ${tail}`
    : `spec-kitty-profile adapter run failed: schema digest mismatch at ${shown}: ${tail}`;
}

function errorCode(error: unknown): unknown {
  return typeof error === "object" && error !== null ? (error as { code?: unknown }).code : undefined;
}

/**
 * The one errno to reason mapping. Reads `.code` only. Anything that is not
 * an explicitly mapped errno (no code, a non-Error value, Node's
 * `ERR_INVALID_ARG_VALUE`, `EACCES`, ...) is `unreadable`.
 */
export function classifyFsError(error: unknown, site: SkProfileFsSite): SkProfileUnavailableReason {
  const code = errorCode(error);
  if (code === "ENOENT") return "absent";
  if (code === "ENOTDIR") {
    return site === "dir-list" ? "not-a-directory" : "absent";
  }
  if (code === "EISDIR" && site === "file") return "is-a-directory";
  return "unreadable";
}

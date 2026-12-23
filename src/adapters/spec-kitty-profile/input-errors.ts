/**
 * input-errors.ts — error vocabulary, message templates, display helpers and
 * errno classification for `spec-kitty-profile` manifest input diagnostics
 * (#236, #241).
 *
 * This module imports nothing (NFR-003): it is pure data and pure functions,
 * so the adapter and the CLI can both depend on it without a cycle. All
 * message text lives here (one template owner); callers only render it.
 */

export type SkProfilePathField = "profilesDir" | "schemaPath" | "doctrineRoot";

export type SkProfileOptionalPathField = "activationConfigPath" | "projectionManifestPath";
export type SkProfileManifestPathField = SkProfilePathField | SkProfileOptionalPathField;
export type SkProfileCaseField = `cases[${number}]` | `cases[${number}].id` | `cases[${number}].profileId`;
export type SkProfileInputField = SkProfileManifestPathField | "schemaSha" | "cases" | SkProfileCaseField;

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

export type SkProfileCasesFoundType =
  | "missing"
  | "null"
  | "number"
  | "boolean"
  | "string"
  | "mapping"
  | "empty list";

export type SkProfileEntryFoundType = "null" | "number" | "boolean" | "string" | "list";

export interface SkProfileTextPosition {
  readonly line: number;
  readonly column: number;
}

export type SkProfileParseFormat = "YAML" | "JSON";

export type SkProfileManifestFileProblem =
  | { readonly kind: "unavailable"; readonly reason: SkProfileUnavailableReason }
  | { readonly kind: "parse"; readonly position?: SkProfileTextPosition };

export type SkProfileManifestValueKind = "unknown-schema-sha" | "duplicate-case-id" | "unknown-profile-id";

export type SkProfileUnavailableReason =
  | "absent"
  | "not-a-directory"
  | "is-a-directory"
  | "unreadable";

/** Where a native filesystem call failed; see `classifyFsError`. */
export type SkProfileFsSite = "file" | "dir-list" | "root-stat";

/** INVALID-FIELD / INVALID-ROOT: complete message, never echoes the value. */
export class SkProfileManifestInputError extends Error {
  readonly field: SkProfileInputField | "(root)";

  constructor(field: SkProfileInputField | "(root)", message: string) {
    super(message);
    this.name = "SkProfileManifestInputError";
    this.field = field;
  }
}

/** UNAVAILABLE: the default message names the field and never a path. */
export class SkProfilePathUnavailableError extends Error {
  readonly field: SkProfileManifestPathField;
  readonly reason: SkProfileUnavailableReason;

  constructor(
    field: SkProfileManifestPathField,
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

/** An optional input file (activation config, projection manifest) that does not parse. */
export class SkProfileFileParseError extends Error {
  readonly field: SkProfileOptionalPathField;
  readonly format: SkProfileParseFormat;
  readonly position?: SkProfileTextPosition;

  constructor(
    field: SkProfileOptionalPathField,
    format: SkProfileParseFormat,
    position?: SkProfileTextPosition,
    options?: { cause?: unknown }
  ) {
    super(fileParseMessage(field, format, position), options);
    this.name = "SkProfileFileParseError";
    this.field = field;
    this.format = format;
    this.position = position;
  }
}

/** The manifest file itself cannot be read or parsed. */
export class SkProfileManifestFileError extends Error {
  readonly problem: SkProfileManifestFileProblem;

  constructor(problem: SkProfileManifestFileProblem, options?: { cause?: unknown }) {
    super(manifestFileMessage(problem), options);
    this.name = "SkProfileManifestFileError";
    this.problem = problem;
  }
}

/** A well-formed value that is wrong (FR-016); `.message` keeps today's text with raw values. */
export class SkProfileManifestValueError extends Error {
  readonly kind: SkProfileManifestValueKind;
  readonly values: readonly string[];

  constructor(kind: SkProfileManifestValueKind, values: readonly string[], options?: { cause?: unknown }) {
    super(manifestValueMessage(kind, values), options);
    this.name = "SkProfileManifestValueError";
    this.kind = kind;
    this.values = values;
  }
}

/** A run that would PASS without grading any profile (FR-015). */
export class SkProfileNoProfilesError extends Error {
  readonly field = "profilesDir" as const;

  constructor(options?: { cause?: unknown }) {
    super(noProfilesMessage(), options);
    this.name = "SkProfileNoProfilesError";
  }
}

export function invalidFieldMessage(field: SkProfileManifestPathField, found: SkProfileFoundType): string {
  return `spec-kitty-profile manifest: field "${field}" must be a non-empty path string (found: ${found})`;
}

/** L3-L5: the phrase follows from the field; never echoes the value. */
export function invalidValueMessage(
  field: "schemaSha" | "cases" | SkProfileCaseField,
  found: SkProfileFoundType | SkProfileCasesFoundType | SkProfileEntryFoundType
): string {
  let expected = "a non-blank string";
  if (field === "cases") expected = "a non-empty list";
  else if (field.endsWith("]")) expected = "a mapping";
  return `spec-kitty-profile manifest: field "${field}" must be ${expected} (found: ${found})`;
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
  field: SkProfileManifestPathField,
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

/** L8. JSON parser text is never positioned: its wording varies and quotes file content. */
export function fileParseMessage(
  field: SkProfileOptionalPathField,
  format: SkProfileParseFormat,
  position?: SkProfileTextPosition,
  shown?: string
): string {
  const path = shown === undefined ? "path" : `path ${shown}`;
  const at = format === "YAML" ? positionText(position) : "";
  return `spec-kitty-profile manifest: field "${field}" ${path} could not be parsed as ${format}${at}`;
}

/** L10/L11 with `shown`; the pathless library message without. */
export function manifestFileMessage(problem: SkProfileManifestFileProblem, shown?: string): string {
  const tail =
    problem.kind === "unavailable"
      ? `is unavailable: ${UNAVAILABLE_TEXT[problem.reason]}`
      : parseProblem(problem.position);
  return shown === undefined
    ? `spec-kitty-profile manifest: the manifest ${problem.kind === "unavailable" ? "path " : ""}${tail}`
    : `cannot read spec-kitty-profile manifest: path ${shown} ${tail}`;
}

/** L12. */
export function noProfilesMessage(shown?: string): string {
  const path = shown === undefined ? "path" : `path ${shown}`;
  return `spec-kitty-profile manifest: field "profilesDir" ${path} directly contains no *.agent.yaml profile`;
}

/**
 * L13-L15. Without `echo`: the library message with raw values. With `echo`:
 * the CLI line, run-failed prefix added and each value passed through it.
 */
export function manifestValueMessage(
  kind: SkProfileManifestValueKind,
  values: readonly string[],
  echo?: (value: string) => string
): string {
  const [first = "", second = ""] = echo === undefined ? values : values.map(echo);
  const text = {
    "unknown-schema-sha": `unknown schemaSha: ${first}; use a supported upstream commit`,
    "duplicate-case-id": `spec-kitty-profile manifest: duplicate case.id "${first}"`,
    "unknown-profile-id": `spec-kitty-profile manifest: case "${first}" references unknown profileId "${second}"`,
  }[kind];
  return echo === undefined ? text : `${runFailedMessage()}: ${text}`;
}

/** F2 reason text (after the profile label). */
export function profileReadProblem(reason: SkProfileUnavailableReason): string {
  return `is unavailable: ${UNAVAILABLE_TEXT[reason]}`;
}

/** F3 reason text (after the profile label); also the L11 tail. */
export function parseProblem(position?: SkProfileTextPosition): string {
  return `could not be parsed as YAML${positionText(position)}`;
}

/** L16. */
export function runFailedMessage(token?: string): string {
  const base = "spec-kitty-profile adapter run failed";
  return token === undefined ? base : `${base} (${token})`;
}

/** L16 token: an errno code or an error class name, never the message. */
export function failureToken(error: unknown): string | undefined {
  const code = errorCode(error);
  if (typeof code === "string" && /^E[A-Z]+$/u.test(code)) return code;
  if (typeof error !== "object" || error === null) return undefined;
  const name = (error as { name?: unknown }).name;
  return typeof name === "string" && name !== "Error" && /^[A-Za-z]*Error$/u.test(name) ? name : undefined;
}

/**
 * PD-14: the raw value starts with one of `portableDiagnosticText`'s own
 * absolute prefixes (POSIX `/` but not `//`, drive `X:\` / `X:/`, backslash
 * UNC `\\`).
 */
export function isAbsoluteManifestValue(value: string): boolean {
  return /^(?:\/(?!\/)|[A-Za-z]:[\\/]|\\\\)/u.test(value);
}

/** Each run of C0/C1 control characters becomes one space (repo-run.ts convention). */
export function cleanControlRuns(value: string): string {
  return value.replace(/[\u0000-\u001f\u007f-\u009f]+/gu, " ");
}

/** The library's display form of a path value in a finding, quotes included. */
export function defaultDisplayPath(value: string): string {
  return isAbsoluteManifestValue(value) ? '"[absolute path]"' : `"${cleanControlRuns(value)}"`;
}

/** The unquoted form of a value echoed by a kept wording (FR-016). */
export function echoManifestValue(value: string): string {
  return isAbsoluteManifestValue(value) ? "[absolute path]" : cleanControlRuns(value);
}

/** FR-012: the label of one profile file under `dir` as written in the manifest. */
export function profileFileLabel(dir: string, name: string, display: (value: string) => string): string {
  return isAbsoluteManifestValue(dir)
    ? `"[absolute path]/${cleanControlRuns(name)}"`
    : display(`${dir}/${name}`);
}

/** `linePos[0]` of a `yaml` parse error, duck-typed (this module imports nothing). */
export function yamlErrorPosition(error: unknown): SkProfileTextPosition | undefined {
  if (typeof error !== "object" || error === null) return undefined;
  const linePos = (error as { linePos?: unknown }).linePos;
  if (!Array.isArray(linePos)) return undefined;
  const start = linePos[0] as { line?: unknown; col?: unknown } | undefined;
  return typeof start?.line === "number" && typeof start.col === "number"
    ? { line: start.line, column: start.col }
    : undefined;
}

export function positionText(position?: SkProfileTextPosition): string {
  return position === undefined ? "" : ` (line ${position.line}, column ${position.column})`;
}

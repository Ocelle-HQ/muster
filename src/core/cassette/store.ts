/**
 * Cassette file persistence (FR-003/FR-004): one directory per suite run,
 * one file per case plus a suite index/provenance file, each serialized as
 * RFC 8785 canonical JSON (C-003: reuses `canonicalJson` verbatim) with a
 * stamped `schemaVersion`.
 *
 * Non-empty-target-directory semantics (plan design decision #2, T016):
 * `writeCassetteCase`/`writeCassetteSuiteIndex` overwrite ONLY the single
 * file they are asked to write — they create the directory if absent, but
 * never enumerate or delete anything else already in it. Re-recording a
 * suite into a directory that already holds files from a prior, unrelated
 * suite therefore leaves those unrelated files untouched; only the files
 * this run actually produces (this suite's case files + its index) change.
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { readReportInputSync } from "../report/binding.js";
import { join } from "node:path";
import { canonicalJson } from "../canonical-json.js";
import { SCHEMA_VERSION, type CassetteCaseFile, type CassetteSuiteIndex } from "./types.js";
import { CassetteIntegrityError } from "./errors.js";
import { computeExchangeDigest, isExchangeDigestFormatValid, verifyExchangeDigest } from "./digest.js";

/**
 * Reserved suite-index filename. Chosen to be extremely unlikely to collide
 * with a real `BehavioralCase.id` (leading underscore + hyphenated multi-
 * word name); callers MUST NOT name a case `_suite-index`.
 */
const SUITE_INDEX_FILENAME = "_suite-index.json";

/**
 * Map a case id to its on-disk filename. Case ids come from manifest data
 * and are not guaranteed filesystem-safe (no path-traversal guarantee
 * either), so every character outside a conservative safe set is replaced
 * with `_` — this also means two case ids differing only in "unsafe"
 * characters could collide on disk; case ids are expected to already be
 * simple slug-like identifiers in practice (every fixture in this repo is).
 */
export function caseFileName(caseId: string): string {
  const safe = caseId.replace(/[^A-Za-z0-9._-]/g, "_");
  return `${safe}.json`;
}

/** Strict v2 shape-check key sets (FR-001): unknown fields are rejected on
 *  every seam — new v2 behavior; the existing CLI-seam validators keep their
 *  own (required-fields-only) checks. */
const CASE_FILE_KEYS: Record<string, true> = { schemaVersion: true, caseId: true, exchanges: true };
const EXCHANGE_KEYS: Record<string, true> = { kind: true, requestHash: true, ordinal: true, request: true, response: true, provenance: true, durationMs: true, exchangeDigest: true };
const PROVENANCE_KEYS: Record<string, true> = { model: true, hostname: true };
const SUITE_INDEX_KEYS: Record<string, true> = { schemaVersion: true, suiteId: true, cases: true, recordedAt: true };
const CASE_ENTRY_KEYS: Record<string, true> = { id: true, runs: true };

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function unknownField(value: Record<string, unknown>, known: Readonly<Record<string, true>>, what: string): string | undefined {
  for (const key of Object.keys(value)) if (known[key] === undefined) return `${what}: unknown field "${key}"`;
  return undefined;
}

/** Version errors name the failing surface's re-record invocation (this seam
 *  is the behave/store family): `behave run --record`, plus the `--force`
 *  discipline for an existing target. */
function versionError(got: string, path: string, caseId?: string): CassetteIntegrityError {
  return new CassetteIntegrityError(
    "version",
    `unsupported cassette schema version "${got}" in ${path}: expected "${SCHEMA_VERSION}"; ` +
      `this cassette predates digest support — re-record with "behave run --record" (add --force for an existing directory, or use a fresh one)`,
    caseId
  );
}

function shapeError(message: string, path: string, caseId?: string): CassetteIntegrityError {
  return new CassetteIntegrityError("shape", `invalid cassette file ${path}: ${message}`, caseId);
}

/** Strict shape check for one case file, run AFTER the read try/catch and
 *  JSON.parse (never inside the catch — a typed error raised there would be
 *  swallowed into `undefined`). Version fires before shape. */
function parseCaseFile(data: unknown, path: string, caseId: string): CassetteCaseFile {
  if (!isObject(data)) throw shapeError("cassette case file must be a JSON object", path, caseId);
  if (typeof data.schemaVersion !== "string") throw shapeError('missing or ill-typed field "schemaVersion"', path, caseId);
  if (data.schemaVersion !== SCHEMA_VERSION) throw versionError(data.schemaVersion, path, caseId);
  const unknown = unknownField(data, CASE_FILE_KEYS, "case file");
  if (unknown !== undefined) throw shapeError(unknown, path, caseId);
  if (typeof data.caseId !== "string") throw shapeError('missing or ill-typed field "caseId"', path, caseId);
  if (!Array.isArray(data.exchanges)) throw shapeError('missing or ill-typed field "exchanges"', path, caseId);
  const pairs = new Set<string>();
  for (const [index, exchange] of data.exchanges.entries()) {
    const where = `exchange ${index}`;
    if (!isObject(exchange)) throw shapeError(`${where}: must be a JSON object`, path, caseId);
    if (exchange.kind !== "chat" && exchange.kind !== "chatWithTools") throw shapeError(`${where}: ill-typed field "kind"`, path, caseId);
    const unknownExchange = unknownField(exchange, EXCHANGE_KEYS, where);
    if (unknownExchange !== undefined) throw shapeError(unknownExchange, path, caseId);
    if (typeof exchange.requestHash !== "string") throw shapeError(`${where}: missing or ill-typed field "requestHash"`, path, caseId);
    if (typeof exchange.ordinal !== "number" || !Number.isSafeInteger(exchange.ordinal) || exchange.ordinal <= 0)
      throw shapeError(`${where}: ill-typed field "ordinal"`, path, caseId);
    if (!isObject(exchange.request)) throw shapeError(`${where}: missing or ill-typed field "request"`, path, caseId);
    if (exchange.kind === "chat") {
      if (typeof exchange.response !== "string") throw shapeError(`${where}: ill-typed field "response"`, path, caseId);
      if (!Array.isArray(exchange.request.messages) || !isObject(exchange.request.opts))
        throw shapeError(`${where}: ill-typed field "request"`, path, caseId);
    } else {
      if (!("response" in exchange)) throw shapeError(`${where}: missing field "response"`, path, caseId);
      if (!Array.isArray(exchange.request.messages) || !Array.isArray(exchange.request.tools))
        throw shapeError(`${where}: ill-typed field "request"`, path, caseId);
    }
    if (!isObject(exchange.provenance)) throw shapeError(`${where}: missing or ill-typed field "provenance"`, path, caseId);
    const unknownProvenance = unknownField(exchange.provenance, PROVENANCE_KEYS, `${where} provenance`);
    if (unknownProvenance !== undefined) throw shapeError(unknownProvenance, path, caseId);
    if (typeof exchange.provenance.model !== "string" || typeof exchange.provenance.hostname !== "string")
      throw shapeError(`${where}: ill-typed provenance field`, path, caseId);
    if (exchange.durationMs !== undefined && (typeof exchange.durationMs !== "number" || !Number.isFinite(exchange.durationMs)))
      throw shapeError(`${where}: ill-typed field "durationMs"`, path, caseId);
    // Digest format routing (contract): missing, non-string, wrong-length, or
    // non-lowercase-hex `exchangeDigest` is a shape violation — required since
    // the v2 bump; a valid-hex mismatch is verified after the shape loop.
    if (!isExchangeDigestFormatValid(exchange.exchangeDigest))
      throw shapeError(`${where}: missing or malformed field "exchangeDigest"`, path, caseId);
    // Duplicate `requestHash:ordinal` PAIRS only — repeated bare ordinals are
    // legitimate (k-of-n cases).
    const pair = `${exchange.requestHash}:${String(exchange.ordinal)}`;
    if (pairs.has(pair)) throw shapeError(`duplicate exchange pair (requestHash:ordinal=${pair})`, path, caseId);
    pairs.add(pair);
  }
  return data as unknown as CassetteCaseFile;
}

/** Strict shape check for the suite index, run AFTER the read try/catch and
 *  JSON.parse; version fires before shape. */
function parseSuiteIndex(data: unknown, path: string): CassetteSuiteIndex {
  if (!isObject(data)) throw shapeError("cassette suite index must be a JSON object", path);
  if (typeof data.schemaVersion !== "string") throw shapeError('missing or ill-typed field "schemaVersion"', path);
  if (data.schemaVersion !== SCHEMA_VERSION) throw versionError(data.schemaVersion, path);
  const unknown = unknownField(data, SUITE_INDEX_KEYS, "suite index");
  if (unknown !== undefined) throw shapeError(unknown, path);
  if (typeof data.suiteId !== "string") throw shapeError('missing or ill-typed field "suiteId"', path);
  if (typeof data.recordedAt !== "string") throw shapeError('missing or ill-typed field "recordedAt"', path);
  if (!Array.isArray(data.cases)) throw shapeError('missing or ill-typed field "cases"', path);
  for (const [index, entry] of data.cases.entries()) {
    const where = `case ${index}`;
    if (!isObject(entry)) throw shapeError(`${where}: must be a JSON object`, path);
    const unknownEntry = unknownField(entry, CASE_ENTRY_KEYS, where);
    if (unknownEntry !== undefined) throw shapeError(unknownEntry, path);
    if (typeof entry.id !== "string") throw shapeError(`${where}: missing or ill-typed field "id"`, path);
    if (typeof entry.runs !== "number" || !Number.isSafeInteger(entry.runs) || entry.runs <= 0)
      throw shapeError(`${where}: ill-typed field "runs"`, path);
  }
  return data as unknown as CassetteSuiteIndex;
}

/** Persist one case's recorded exchanges (FR-003). Creates `dir` if absent;
 *  overwrites only this case's own file. */
export function writeCassetteCase(dir: string, caseFile: CassetteCaseFile): void {
  // Stamp at the serialization choke point (data-model "Writer seams"):
  // in place, before canonicalJson; idempotent — the digest excludes its
  // own field.
  for (const exchange of caseFile.exchanges) exchange.exchangeDigest = computeExchangeDigest(exchange);
  mkdirSync(dir, { recursive: true });
  const path = join(dir, caseFileName(caseFile.caseId));
  writeFileSync(path, canonicalJson(caseFile), "utf8");
}

/**
 * Load one case's cassette file, or `undefined` when no file exists for
 * `caseId` in `dir` (a whole-case miss — the caller's replay-miss handling
 * covers this, not a thrown error here).
 */
export function readCassetteCase(dir: string, caseId: string): CassetteCaseFile | undefined {
  const path = join(dir, caseFileName(caseId));
  let raw: string;
  try {
    raw = readReportInputSync(path,"cassette").toString("utf8");
  } catch {
    return undefined;
  }
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new CassetteIntegrityError("corrupt", `cassette case file is not valid JSON: ${path}`, caseId);
  }
  const parsed = parseCaseFile(data, path, caseId);
  for (const [index, exchange] of parsed.exchanges.entries()) {
    verifyExchangeDigest(exchange, { caseId, index });
  }
  return parsed;
}

/** Persist the suite index/provenance file (FR-003/design decision #1).
 *  Creates `dir` if absent; overwrites only the index file. */
export function writeCassetteSuiteIndex(dir: string, index: CassetteSuiteIndex): void {
  mkdirSync(dir, { recursive: true });
  const path = join(dir, SUITE_INDEX_FILENAME);
  writeFileSync(path, canonicalJson(index), "utf8");
}

/** Load the suite index file, or `undefined` when `dir` has none. */
export function readCassetteSuiteIndex(dir: string): CassetteSuiteIndex | undefined {
  const path = join(dir, SUITE_INDEX_FILENAME);
  let raw: string;
  try {
    raw = readReportInputSync(path,"cassette").toString("utf8");
  } catch {
    return undefined;
  }
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new CassetteIntegrityError("corrupt", `cassette suite index is not valid JSON: ${path}`);
  }
  return parseSuiteIndex(data, path);
}

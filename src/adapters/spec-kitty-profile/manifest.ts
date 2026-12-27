/**
 * manifest.ts — `SkProfileManifest`/`SkProfileCase` types, manifest loading,
 * path resolution, and `validateManifest` for the spec-kitty-profile
 * adapter (WP01 T002, FR-001).
 *
 * A malformed manifest must fail fast and loudly (the CLI layer maps a
 * thrown error here to exit code 2) — never silently under-report.
 *
 * C-001/C-003: no import from `src/core/` or from `spec-kitty`; plain
 * YAML/JSON file reads only.
 */

import { readReportInput } from "../../core/report/binding.js";
import { isAbsolute, resolve } from "node:path";
import { parse as parseYaml } from "yaml";

import {
  SK_PROFILE_PATH_FIELDS,
  SkProfileManifestFileError,
  SkProfileManifestInputError,
  SkProfileManifestValueError,
  classifyFsError,
  invalidFieldMessage,
  invalidRootMessage,
  invalidValueMessage,
  yamlErrorPosition,
  type SkProfileCaseField,
  type SkProfileCasesFoundType,
  type SkProfileEntryFoundType,
  type SkProfileFoundType,
  type SkProfileOptionalPathField,
  type SkProfileRootType,
} from "./input-errors.js";

/**
 * The adapter's single input document (FR-001, extended per research.md
 * R2/post-spec-gate correction). `schemaSha` and `doctrineRoot` are
 * required — not optional — fields.
 */
export interface SkProfileManifest {
  readonly version: string;
  readonly profilesDir: string;
  readonly schemaPath: string;
  readonly schemaSha: string;
  readonly doctrineRoot: string;
  readonly activationConfigPath?: string;
  readonly projectionManifestPath?: string;
  readonly cases: readonly SkProfileCase[];
}

/** A named report-grouping filter (research.md R1) — not an independent run. */
export interface SkProfileCase {
  readonly id: string;
  readonly profileId?: string;
}

/**
 * Deterministic UTF-16 code-unit string comparator — never `localeCompare`
 * (NFR-001/C-002 byte-stability). Copied locally per this WP's own hard
 * rule: this adapter must not depend on sibling adapters
 * (`memory-utilization`/`tools`) for this small helper.
 */
export function compareStrings(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

/**
 * Read and parse the raw manifest file at `path`. Supports both YAML and
 * JSON (JSON is valid YAML, so a single `yaml.parse` call handles both,
 * matching the worked example in `quickstart.md`, which uses `.yaml`).
 * Throws `SkProfileManifestFileError` (no path in its message) on read or
 * parse failure — the CLI layer maps this to exit code 2; this module never
 * attempts that mapping itself.
 */
export async function loadSkProfileManifest(path: string): Promise<unknown> {
  let raw: string;
  try {
    raw = (await readReportInput(path, "manifest")).toString("utf8");
  } catch (error) {
    throw new SkProfileManifestFileError(
      { kind: "unavailable", reason: classifyFsError(error, "file") },
      { cause: error }
    );
  }
  try {
    return parseYaml(raw, { logLevel: "error" });
  } catch (error) {
    throw new SkProfileManifestFileError({ kind: "parse", position: yamlErrorPosition(error) }, { cause: error });
  }
}

/**
 * Pure, filesystem-free shape check of a parsed manifest document (#236,
 * #241). Returns `raw` itself (untrimmed, same object) typed as
 * `SkProfileManifest`. Checked in this order, and the first failure throws
 * `SkProfileManifestInputError` with no later check running:
 *
 * 1. the root is a mapping;
 * 2. `profilesDir`, `schemaPath`, `doctrineRoot` are non-blank strings;
 * 3. `schemaSha` is a non-blank string;
 * 4. `cases` is a non-empty list of mappings, each with a non-blank string
 *    `id` and, unless absent, a non-blank string `profileId`;
 * 5. `activationConfigPath` and `projectionManifestPath`, unless absent, are
 *    non-blank strings (`null` is not absent).
 *
 * "Absent" means `undefined`, not "no own property": the resolver writes both
 * optional keys, and a resolved manifest is checked again by the adapter.
 *
 * Deliberately NOT checked (C-001): `version` and unknown keys.
 */
export function checkSkProfileManifestInput(raw: unknown): SkProfileManifest {
  if (!isMapping(raw)) {
    throw new SkProfileManifestInputError("(root)", invalidRootMessage(foundRootType(raw)));
  }
  for (const field of SK_PROFILE_PATH_FIELDS) {
    const value = raw[field];
    if (!isNonBlankString(value)) {
      throw new SkProfileManifestInputError(field, invalidFieldMessage(field, foundType(value)));
    }
  }
  assertNonBlankValue("schemaSha", raw.schemaSha);
  assertCasesShape(raw.cases);
  for (const field of OPTIONAL_PATH_FIELDS) {
    const value = raw[field];
    if (value !== undefined && !isNonBlankString(value)) {
      throw new SkProfileManifestInputError(field, invalidFieldMessage(field, foundType(value)));
    }
  }
  return raw as unknown as SkProfileManifest;
}

const OPTIONAL_PATH_FIELDS: readonly SkProfileOptionalPathField[] = [
  "activationConfigPath",
  "projectionManifestPath",
];

function isMapping(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonBlankString(value: unknown): boolean {
  return typeof value === "string" && value.trim().length > 0;
}

function invalidValue(
  field: "schemaSha" | "cases" | SkProfileCaseField,
  found: SkProfileFoundType | SkProfileCasesFoundType | SkProfileEntryFoundType
): SkProfileManifestInputError {
  return new SkProfileManifestInputError(field, invalidValueMessage(field, found));
}

function assertNonBlankValue(field: "schemaSha" | SkProfileCaseField, value: unknown): void {
  if (!isNonBlankString(value)) throw invalidValue(field, foundType(value));
}

/** `cases` and its entries, in list order; per entry: mapping, `id`, `profileId`. */
function assertCasesShape(cases: unknown): void {
  if (!Array.isArray(cases)) {
    throw invalidValue("cases", typeof cases === "string" ? "string" : (foundType(cases) as SkProfileCasesFoundType));
  }
  if (cases.length === 0) throw invalidValue("cases", "empty list");
  cases.forEach((entry: unknown, index) => {
    if (!isMapping(entry)) {
      throw invalidValue(
        `cases[${index}]`,
        typeof entry === "string" ? "string" : (foundType(entry) as SkProfileEntryFoundType)
      );
    }
    assertNonBlankValue(`cases[${index}].id`, entry.id);
    if (entry.profileId !== undefined) assertNonBlankValue(`cases[${index}].profileId`, entry.profileId);
  });
}

function foundType(value: unknown): SkProfileFoundType {
  if (value === undefined) return "missing";
  if (value === null) return "null";
  if (typeof value === "number" || typeof value === "bigint") return "number";
  if (typeof value === "boolean") return "boolean";
  if (Array.isArray(value)) return "list";
  if (typeof value === "string") return "blank string";
  return "mapping";
}

function foundRootType(value: unknown): SkProfileRootType {
  if (value === undefined || value === null) return "empty or null document";
  if (typeof value === "number" || typeof value === "bigint") return "number";
  if (typeof value === "boolean") return "boolean";
  if (typeof value === "string") return "string";
  return "list";
}

/** Resolve `p` (if present) against `manifestDir`, leaving already-absolute paths untouched. */
function resolveAgainst(manifestDir: string, p: string): string {
  return isAbsolute(p) ? p : resolve(manifestDir, p);
}

/**
 * Resolve every path-shaped field of `raw` (`profilesDir`, `schemaPath`,
 * `doctrineRoot`, `activationConfigPath`, `projectionManifestPath`) to an
 * absolute path against `manifestDir` — mirrors `memory-utilization`'s
 * `resolveMemoryUtilizationManifestPaths` pattern (`src/cli/index.ts`).
 * `schemaSha` and `cases[].id`/`cases[].profileId` are not paths and are
 * left untouched.
 */
export function resolveSkProfileManifestPaths(
  raw: SkProfileManifest,
  manifestDir: string
): SkProfileManifest {
  return {
    ...raw,
    profilesDir: resolveAgainst(manifestDir, raw.profilesDir),
    schemaPath: resolveAgainst(manifestDir, raw.schemaPath),
    doctrineRoot: resolveAgainst(manifestDir, raw.doctrineRoot),
    activationConfigPath:
      raw.activationConfigPath === undefined
        ? undefined
        : resolveAgainst(manifestDir, raw.activationConfigPath),
    projectionManifestPath:
      raw.projectionManifestPath === undefined
        ? undefined
        : resolveAgainst(manifestDir, raw.projectionManifestPath),
  };
}

/** Throws on the first duplicate `case.id` found, in byte-stable (sorted) order. */
function assertNoDuplicateCaseIds(manifest: SkProfileManifest): void {
  const ids = manifest.cases.map((c) => c.id).sort(compareStrings);
  for (let i = 1; i < ids.length; i++) {
    if (ids[i] === ids[i - 1]) {
      throw new SkProfileManifestValueError("duplicate-case-id", [ids[i] as string]);
    }
  }
}

/** Throws if any `case.profileId` does not appear in the supplied `profileIds` set. */
function assertCaseProfileIdsResolve(
  manifest: SkProfileManifest,
  profileIds: readonly string[]
): void {
  const known = new Set(profileIds);
  for (const kase of manifest.cases) {
    if (kase.profileId !== undefined && !known.has(kase.profileId)) {
      throw new SkProfileManifestValueError("unknown-profile-id", [kase.id, kase.profileId]);
    }
  }
}

/**
 * Validate a manifest against the already-loaded set of `profileIds`
 * (this function does not load profiles itself, keeping it pure over
 * already-known data — mirrors `memory-utilization`'s `validateCase`
 * fail-fast pattern). Throws on the first violation found; never returns a
 * result object.
 */
export function validateManifest(
  manifest: SkProfileManifest,
  profileIds: readonly string[]
): void {
  assertCasesShape(manifest.cases);
  assertNoDuplicateCaseIds(manifest);
  assertCaseProfileIdsResolve(manifest, profileIds);
}

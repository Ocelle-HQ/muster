/**
 * schema.ts — FR-002: Ajv2020 schema-conformance check against the
 * SHA-pinned vendored `agent-profile.schema.yaml` (WP01 T004).
 *
 * Critical import (research.md R4): the upstream schema's own header is
 * `$schema: https://json-schema.org/draft/2020-12/schema`. Ajv 8.x's
 * default export only supports draft-07, so this module imports the
 * `ajv/dist/2020` entry point instead — the same `.default ?? Module`
 * CJS/ESM interop idiom `src/adapters/openclaw-sop/manifest.ts:15-17` uses
 * for plain `Ajv`, applied here to the 2020 entry point (an independently
 * verified requirement of *this* schema's own `$schema` header, not
 * borrowed from `openclaw-sop`'s own draft-07 usage).
 *
 * C-001/C-003: no import from `src/core/` or from `spec-kitty`; the schema
 * file is read as a plain local file, never fetched over the network.
 */

import { readReportInputSync } from "../../core/report/binding.js";
import { createHash } from "node:crypto";
import Ajv2020Module from "ajv/dist/2020.js";
import { parse as parseYaml } from "yaml";

import { err, type SkProfileFinding } from "./findings.js";
import {
  classifyFsError,
  SkProfileManifestValueError,
  SkProfilePathUnavailableError,
  SkProfileSchemaDigestError,
} from "./input-errors.js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const Ajv2020 = (Ajv2020Module as any).default ?? Ajv2020Module;

interface AjvValidateFunction {
  (data: unknown): boolean;
  errors?: Array<{ instancePath: string; message?: string }> | null;
}

interface AjvInstance {
  compile: (schema: unknown) => AjvValidateFunction;
}

/**
 * SK's own stable repo-relative path to the schema file (research.md R7).
 * A compile-time constant combined with the manifest-supplied `schemaSha` —
 * never a literal `@<SHA>` path segment, and never read from the schema
 * file's own `$comment` (spec.md's Dependencies & Assumptions explicitly
 * rejects that alternative).
 */
const SCHEMA_UPSTREAM_PATH = "src/doctrine/schemas/agent-profile.schema.yaml";

/** Build `source.normative` for schema-conformance findings (FR-002, research.md R7). */
export function schemaNormativeSource(schemaSha: string): string {
  return `https://github.com/Priivacy-ai/spec-kitty/blob/${schemaSha}/${SCHEMA_UPSTREAM_PATH}`;
}

// Both commits contain the same upstream blob. Only the launch commit has
// reviewed local copies with the example and fixture vendoring headers.
const upstreamDigest = "8111d1952ee5fb9890fbcdaa51ab9bd1c38c6b1a610b9e173a129da65bafc6ff";
const trustedDigests: ReadonlyMap<string, ReadonlySet<string>> = new Map([
  ["ebfbaddd653789417f89b040320ccfe452f15424", new Set([
    upstreamDigest,
    "67861fac2c48646246f92cdf31aeb258cade59bfcad254219cbd1794a5712961",
    "b32b6606e9d4197fb0f9fe0f46d7c2735d5cddca0813d682979006654944bf79",
  ])],
  ["c425bc188995b5b9a04bece05b511ba81896ce7f", new Set([upstreamDigest])],
]);

export type ProfileSchemaCheck = (
  rawProfileYaml: unknown, label: string, profileId: string
) => SkProfileFinding[];

/**
 * Verify and compile one immutable snapshot for this adapter invocation.
 *
 * #236: an unavailable schema file throws `SkProfilePathUnavailableError`
 * (`schemaPath`, reason from `classifyFsError(…, "file")`) and an untrusted
 * digest throws `SkProfileSchemaDigestError`. Neither message carries the
 * path; the native error stays on `cause`.
 */
export function prepareProfileSchema(schemaPath: string, schemaSha: string): ProfileSchemaCheck {
  const accepted = trustedDigests.get(schemaSha);
  if (accepted === undefined) throw new SkProfileManifestValueError("unknown-schema-sha", [schemaSha]);
  let bytes: Buffer;
  try {
    bytes = readReportInputSync(schemaPath, "fixture");
  } catch (error) {
    throw new SkProfilePathUnavailableError("schemaPath", classifyFsError(error, "file"), { cause: error });
  }
  const digest = createHash("sha256").update(bytes).digest("hex");
  if (!accepted.has(digest)) throw new SkProfileSchemaDigestError(digest, schemaSha);
  const ajv = new Ajv2020({ allErrors: true, strict: false }) as AjvInstance;
  const validate = ajv.compile(parseYaml(bytes.toString("utf8"), { logLevel: "error" }));
  const normative = schemaNormativeSource(schemaSha);
  return (rawProfileYaml, label, profileId) => {
    if (validate(rawProfileYaml)) return [];
    return (validate.errors ?? []).map((ajvError) =>
      err(
        "schema-conformance-violation",
        profileId,
        ajvError.instancePath.trim().length > 0 ? ajvError.instancePath.trim() : "(root)",
        `${label}: ${ajvError.message ?? "schema validation failed"}`,
        normative
      )
    );
  };
}

/** Single-profile entry point; suite callers prepare once and reuse their check. */
export function checkSchemaConformance(
  rawProfileYaml: unknown,
  schemaPath: string,
  filePath: string,
  profileId: string,
  schemaSha: string
): SkProfileFinding[] {
  return prepareProfileSchema(schemaPath, schemaSha)(rawProfileYaml, filePath, profileId);
}

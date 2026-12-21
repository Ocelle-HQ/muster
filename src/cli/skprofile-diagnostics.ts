/**
 * skprofile-diagnostics.ts — CLI-boundary rendering of `muster skprofile run`
 * manifest input diagnostics (#236, plan PD-3/PD-14).
 *
 * The adapter raises typed, path-free errors (`field`, `reason`, and for the
 * digest the `digest`/`schemaSha`). This module re-renders them with the
 * manifest value as the operator wrote it, taken from the validated
 * pre-resolution manifest (`checkSkProfileManifestInput` output), never from
 * `resolveSkProfileManifestPaths` output, so no resolved private path can
 * reach the message (FR-005, BD-4). All template text stays in the adapter's
 * `input-errors.ts`; this module only supplies the display value.
 */

import {
  SkProfilePathUnavailableError,
  SkProfileSchemaDigestError,
  digestMismatchMessage,
  unavailableMessage,
} from "../adapters/spec-kitty-profile/input-errors.js";
import type { SkProfileManifest } from "../adapters/spec-kitty-profile/manifest.js";
import { portableDiagnosticText } from "./report/static.js";

/**
 * PD-14: the raw value starts with one of `portableDiagnosticText`'s own
 * absolute prefixes (POSIX `/` but not `//`, drive `X:\` / `X:/`, backslash
 * UNC `\\`). It only classifies; the token emitted is the helper's own.
 */
const isAbsoluteManifestValue = /^(?:\/(?!\/)|[A-Za-z]:[\\/]|\\\\)/u;

/** Runs of C0/C1 control characters; each run becomes one space (repo-run.ts convention). */
const CONTROL_RUN = /[\u0000-\u001f\u007f-\u009f]+/gu;

/**
 * The display form of a manifest path value, quotes included. An absolute
 * value is exactly `"[absolute path]"` whatever else it contains (quotes
 * too); any other value is echoed as written, with control-character runs
 * replaced by one space, and passed through `portableDiagnosticText` (which
 * still folds an embedded absolute tail; see contracts/diagnostics.md for the
 * accepted residuals).
 */
export function displayManifestPath(value: string): string {
  if (isAbsoluteManifestValue.test(value)) return '"[absolute path]"';
  return portableDiagnosticText(`"${value.replace(CONTROL_RUN, " ")}"`, () => undefined);
}

/**
 * Render an adapter-run failure from the validated pre-resolution `input`,
 * or `undefined` so the caller falls back to the generic
 * `spec-kitty-profile adapter run failed: …` line.
 */
export function describeSkProfileRunFailure(error: unknown, input: SkProfileManifest): string | undefined {
  if (error instanceof SkProfilePathUnavailableError) {
    return unavailableMessage(error.field, error.reason, displayManifestPath(input[error.field] ?? ""));
  }
  if (error instanceof SkProfileSchemaDigestError) {
    return digestMismatchMessage(error.digest, error.schemaSha, displayManifestPath(input.schemaPath));
  }
  return undefined;
}

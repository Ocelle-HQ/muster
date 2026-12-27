/**
 * skprofile-diagnostics.ts — CLI-boundary rendering of `muster skprofile run`
 * diagnostics (#236 plan PD-3/PD-14, #241 plan PD-4/PD-6/PD-7).
 *
 * The adapter raises typed, path-free errors. This module re-renders them
 * with the value as the operator wrote it: a manifest field from the
 * validated pre-resolution manifest (`checkSkProfileManifestInput` output,
 * never `resolveSkProfileManifestPaths` output), and the manifest file from
 * the command-line argument as typed. No resolved private path can reach a
 * message (BD-4, BD-6). Any other error becomes one line that names at most
 * an errno code or an error class, never the error's message (FR-013). All
 * template text stays in the adapter's `input-errors.ts`; this module only
 * supplies the display values.
 */

import {
  SkProfileFileParseError,
  SkProfileManifestFileError,
  SkProfileManifestInputError,
  SkProfileManifestValueError,
  SkProfileNoProfilesError,
  SkProfilePathUnavailableError,
  SkProfileSchemaDigestError,
  defaultDisplayPath,
  digestMismatchMessage,
  echoManifestValue,
  failureToken,
  fileParseMessage,
  manifestFileMessage,
  manifestValueMessage,
  noProfilesMessage,
  runFailedMessage,
  unavailableMessage,
} from "../adapters/spec-kitty-profile/input-errors.js";
import type { SkProfileManifest } from "../adapters/spec-kitty-profile/manifest.js";
import { portableDiagnosticText } from "./report/static.js";

/**
 * The display form of a path value, quotes included. An absolute value is
 * exactly `"[absolute path]"` whatever else it contains (quotes too); any
 * other value is echoed as written, with control-character runs replaced by
 * one space (`defaultDisplayPath`), and passed through
 * `portableDiagnosticText` (which still folds an embedded absolute tail; see
 * #236 contracts/diagnostics.md for the accepted residuals). Also the
 * `displayPath` the CLI hands the adapter for findings (PD-7).
 */
export function displayManifestPath(value: string): string {
  return portableDiagnosticText(defaultDisplayPath(value), () => undefined);
}

/**
 * The one stderr message for an adapter-run failure (contracts §3 L1-L9,
 * L12-L16), from the validated pre-resolution `input`. Never `undefined`:
 * an error this module does not know becomes the FR-013 line.
 */
export function describeSkProfileRunFailure(error: unknown, input: SkProfileManifest): string {
  if (error instanceof SkProfileManifestInputError) return error.message;
  if (error instanceof SkProfilePathUnavailableError) {
    return unavailableMessage(error.field, error.reason, displayManifestPath(input[error.field] ?? ""));
  }
  if (error instanceof SkProfileFileParseError) {
    return fileParseMessage(error.field, error.format, error.position, displayManifestPath(input[error.field] ?? ""));
  }
  if (error instanceof SkProfileSchemaDigestError) {
    return digestMismatchMessage(error.digest, error.schemaSha, displayManifestPath(input.schemaPath));
  }
  if (error instanceof SkProfileNoProfilesError) return noProfilesMessage(displayManifestPath(input.profilesDir));
  if (error instanceof SkProfileManifestValueError) {
    return manifestValueMessage(error.kind, error.values, echoManifestValue);
  }
  return runFailedMessage(failureToken(error));
}

/**
 * The one stderr message for a manifest that cannot be read or parsed (L10,
 * L11), showing `manifestPath` as typed on the command line (BD-6).
 */
export function describeSkProfileManifestFailure(error: unknown, manifestPath: string): string {
  if (error instanceof SkProfileManifestFileError) {
    return manifestFileMessage(error.problem, displayManifestPath(manifestPath));
  }
  return runFailedMessage(failureToken(error));
}

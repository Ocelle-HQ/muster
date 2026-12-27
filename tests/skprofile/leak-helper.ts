/**
 * leak-helper.ts — shared no-private-path assertion for the #236 CLI tests
 * (plan PD-9; owned by WP04, reused by WP05). Not a test file.
 *
 * Needles are the machine-specific directories a diagnostic could leak:
 * `tmpdir()`, `process.cwd()`, `os.homedir()` and the caller's own manifest
 * directories, each in its raw and `/`-normalised spelling, plus the
 * `realpathSync.native` form when it differs (8.3 short names on Windows,
 * `/private/var` on macOS). Needles shorter than 3 characters or equal to
 * `/` are dropped, because an echoed relative value such as `"./nope"`
 * legitimately contains `/`. On win32 the comparison is case-insensitive.
 */

import { realpathSync } from "node:fs";
import { homedir, tmpdir } from "node:os";

const caseInsensitive = process.platform === "win32";

function fold(text: string): string {
  return caseInsensitive ? text.toLowerCase() : text;
}

function spellings(dir: string): string[] {
  const forms = [dir];
  try {
    const real = realpathSync.native(dir);
    if (real !== dir) forms.push(real);
  } catch {
    // A directory that no longer exists has no realpath; its raw form still counts.
  }
  return forms.flatMap((form) => [form, form.replace(/\\/gu, "/")]);
}

/** The de-duplicated needle list for `manifestDirs` plus the process-wide directories. */
export function leakNeedles(manifestDirs: readonly string[]): string[] {
  const dirs = [...manifestDirs, tmpdir(), process.cwd(), homedir()];
  const seen = new Set<string>();
  const needles: string[] = [];
  for (const needle of dirs.flatMap(spellings)) {
    if (needle.length < 3 || needle === "/") continue;
    const key = fold(needle);
    if (seen.has(key)) continue;
    seen.add(key);
    needles.push(needle);
  }
  for (const dir of manifestDirs) {
    if (!seen.has(fold(dir))) {
      throw new Error("leak-helper: the caller's manifest directory is not among the needles");
    }
  }
  return needles;
}

/** The first needle found in `text`, or `undefined`. */
export function findPathLeak(text: string, manifestDirs: readonly string[]): string | undefined {
  const haystack = fold(text);
  return leakNeedles(manifestDirs).find((needle) => haystack.includes(fold(needle)));
}

/** Throws if `text` contains a private directory (see the module comment). */
export function assertNoPathLeak(text: string, manifestDirs: string | readonly string[]): void {
  const dirs = typeof manifestDirs === "string" ? [manifestDirs] : manifestDirs;
  if (dirs.length === 0) throw new Error("leak-helper: no manifest directory given");
  const leak = findPathLeak(text, dirs);
  if (leak !== undefined) {
    // The text itself is not echoed: it holds the private path.
    const at = fold(text).indexOf(fold(leak));
    throw new Error(`output leaks a private path at offset ${at} (needle length ${leak.length})`);
  }
}

/** FR-003: tokens that must never reach the user for an input error. */
export const RAW_ERROR_TOKENS = ["unexpected error", "TypeError", "ENOENT", "EISDIR", "ENOTDIR", "EACCES"] as const;

/** Throws if `text` carries a raw internal error or errno token (FR-003). */
export function assertNoRawErrorText(text: string): void {
  const token = RAW_ERROR_TOKENS.find((candidate) => text.includes(candidate));
  if (token !== undefined) {
    // The text itself is not echoed: a raw errno message usually holds a path.
    throw new Error(`output carries raw error text "${token}" at offset ${text.indexOf(token)}`);
  }
}
